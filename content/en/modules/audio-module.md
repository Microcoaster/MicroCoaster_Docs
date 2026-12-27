---
title: Audio Module
description: The sound module. Tracks on a microSD card, played on order from the Web App. Wiring, file formats, commands and current state.
forum: effets
status: dev
updated: 2026-12-27
---

:::note In development
Playback and the link with the server work. The firmware is at version 0.0.0 and the module is not on sale.
:::

## How it works

An ESP32 reads tracks stored on a microSD card and sends them over I2S to an amplifier. The server triggers playback at the right moment of the ride: a train leaving, a pass through the station, the sound of an element.

The module knows nothing about the layout. It receives a file name, finds it on the card and plays it. Without a delay, it answers once playback has started, or with a generic playback error when the file is missing or the card is not mounted. With a `delay`, it answers success at once, and a missing file only shows on the serial console.

::diagram audio

## Specifications

| | |
| --- | --- |
| Firmware | 0.0.0, dated 4 October 2025 |
| Files | `.mp3` and `.wav`, at the root of the microSD card |
| Amplifier | MAX98357, on I2S, without master clock |
| Volume | 0 to 100, 50 at start-up |
| Volume changes | Made in small steps when the jump is large, to avoid a crackle |
| Start and stop of a track | Short fade in and fade out |
| Flash memory | One program slot of 2.6 MB and 1.4 MB of file system. No update over Wi-Fi: the module is flashed by USB |
| Serial console | 115 200 baud |

## Wiring and components

Two buses share the board and must stay on separate pins. Mixing them is the first cause of choppy playback.

| Bus | Signal | ESP32 pin |
| --- | --- | --- |
| I2S, to the amplifier | BCLK, bit clock | GPIO 26 |
| | LRC, word select | GPIO 25 |
| | DIN, samples | GPIO 22 |
| SPI, to the microSD card | CS, card select | GPIO 13 |
| | MOSI, data to the card | GPIO 23 |
| | MISO, data from the card | GPIO 19 |
| | SCK, clock | GPIO 18 |
| Status LED | | GPIO 2 |

The sound stays digital up to the amplifier. This avoids running a weak analogue signal next to the power lines of the other modules.

## Compatibility and variants

The module follows the same link as the others: see [Protocol](/firmware/protocol). Two names differ between the code of the firmware and its README.

| | Firmware 0.0.0 | Web App |
| --- | --- | --- |
| Module ID | `MC-0001-AP` in `include/env.h.example`, `MC-0001-AU` in the example of the README | Only accepts IDs ending in `AP` or `ST` |
| Module type | `audio-player` in the code, `audio` in the README | Shows it as Audio Player |

## Using it

### Preparing the card

Put the audio files at the root of the microSD card, with a name ending in `.mp3` or `.wav`. The module lists them for the Web App when asked.

### Commands

The server sends them in `data.command`, with their settings in `data.params`.

| Command | Settings | Effect |
| --- | --- | --- |
| `audio_list_request` | | Sends back the list of files on the card |
| `audio_play` | `filename`, and `delay` in milliseconds if wanted | Plays the file, at once or after the delay |
| `audio_pause` | | Pauses |
| `audio_stop` | | Stops |
| `audio_volume` | `level`, 0 to 100 | Sets the volume |

The module answers each command with a `command_response`, and sends `audio_status_update` and `audio_volume_update` when its state changes.

The README still lists remote volume control and the queueing of several tracks as work to do. The volume command is present in the code of version 0.0.0. Queueing is not.

### In the Web App

The audio module shows a playlist, Play, Pause and Stop buttons, a volume control and a status indicator. There is no upload control: the files are copied straight to the SD card. To add it to your account, see [Adding and controlling modules](/app/modules).

## Common problems

### Playback is choppy

Check that the I2S bus and the SPI bus do not share a pin. It is the first cause given by the team.

### A sound does not play

Without a delay, the module answers the server with a generic playback error. With a delay, the failure only shows on the serial console. Check the name, its extension and that the file is at the root of the card.

### The list of tracks is empty

The heartbeat of the module says whether the card is mounted. Read the serial console at 115 200 baud at start-up: the mounting of the card is traced there.

For anything else, ask in the Effects forum, linked at the bottom of this page.

## Sources

- `Module-Audio` repository, `src/main.cpp`, `include/env.h.example`, `partitions.csv`, CHANGELOG and README, version 0.0.0: pins, formats, commands, volume, memory layout.
- `MicroCoasterWebApp` repository, version 0.1.0: the controls of the interface and the accepted module IDs.
- MicroCoaster Discord, open-discussion channel, 6 September 2025 (taken up in the forum, Effects section): the sound system announced as close.
