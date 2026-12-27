---
title: Protocol between modules and the Web App
nav: Protocol
description: For developers. How a module connects to the server, identifies itself, receives commands, reports its state, and when the server drops it.
forum: firmware
updated: 2026-12-27
---

This page describes the link as it is written in the Web App 0.1.0 and in the firmware of the Switch Track 2.0.0 and of the audio module 0.0.0.

:::warning Switch Track 2.0.0 does not answer the ping
The firmware of the `Switch-Track` repository and the LED test bench `ESP-32-led` have no `ping` handling. The Web App 0.1.0 sends a `ping` every 6 s after the identification and closes the link when no `pong` comes within 2 s. As they are, both go online and offline in a loop, and the 30 s heartbeat is never reached. The audio module 0.0.0 and the copy `esp/switch-track.cpp` kept in the Web App repository answer the `ping`.
:::

## Two channels

The server talks to two kinds of clients and uses one channel for each.

| Link | Technology | Why |
| --- | --- | --- |
| Server to browsers | Socket.io | Automatic reconnection, fallback when the network is poor, one room per user |
| Server to modules | Raw WebSocket | No extra layer. A microcontroller has neither the memory nor the need for more |

The modules connect to the `/esp32` path of the server. Every message is a JSON object with a `type` field.

## Who decides

The server is the only authority. A module never decides to move by itself: it carries out an order from the server, which alone knows the full state of the layout. The two exceptions are safety rules, listed on the [Modules](/modules/overview#one-principle-for-all-of-them) page.

## The exchange, step by step

::diagram protocol

## Identification

A module identifies itself as soon as the connection opens.

```json
{
  "type": "module_identify",
  "moduleId": "MC-0001-ST",
  "password": "<module secret>",
  "moduleType": "switch-track",
  "uptime": 12345,
  "position": "left"
}
```

| Field | Meaning |
| --- | --- |
| `moduleId` | The ID of the module, of the form `MC-0001-ST` |
| `password` | The secret of the module, checked against the modules known to the server |
| `moduleType` | `switch-track` for the switch, `audio-player` in the code of the audio module |
| `uptime` | Time since start-up, in milliseconds |
| `position` | State specific to the type, here the position of the switch |

The server answers:

```json
{
  "type": "connected",
  "status": "authenticated",
  "initialState": { "uptime": 12345, "position": "left" }
}
```

Every later message of the module carries its `moduleId` and its `password` again. If the ID of a message is not the one that was authenticated, the server closes the link.

If the same module connects a second time, the server closes the older connection and keeps the new one.

## Commands

The server sends a command.

```json
{
  "type": "command",
  "data": { "command": "switch_left" },
  "timestamp": "2026-12-27T10:00:00.000Z"
}
```

The module answers with a `command_response` that repeats the command and gives a `status`: `success`, `error` or `unknown_command`. The Switch Track adds its `position`, the audio module adds a `message`. Only the audio module uses `error`.

## Commands of each module

| Module | Commands | Sheet |
| --- | --- | --- |
| Switch Track 2.0.0 | `switch_left`, `switch_right`, `get_position`, and the aliases `left`, `switch_to_A`, `right`, `switch_to_B` | [Switch Track](/modules/switch-track#commands) |
| Audio module 0.0.0 | `audio_list_request`, `audio_play`, `audio_pause`, `audio_stop`, `audio_volume` | [Audio Module](/modules/audio-module#commands) |
| Lift hill 0.1.0 | Not defined yet | [Lift hill](/drive/smart-lift-hill) |
| Launch Track 0.1.0 | Not defined yet | [Launch Track](/drive/launch-track) |
| Smoke Machine 0.1.0-alpha | `STATUS`, `SET_DURATION`, `SMOKE`, in another message shape | [Smoke Machine](/modules/smoke-machine#commands) |

:::warning The smoke module does not follow this page yet
Its specification puts the order in a `cmd` field and answers with `ok` and `state`. It has no `type`, no `data.command` and no `command_response`. One of the two will have to change before it can talk to the server.
:::

## Messages from the module

| Type | When | Contents |
| --- | --- | --- |
| `module_identify` | On connection | ID, secret, type, uptime, state |
| `command_response` | After each command | Command, status, and position or message |
| `telemetry` | Every 10 s | Uptime, state, `status: "operational"` |
| `heartbeat` | Every 30 s on the switch, every 60 s on the audio module | Uptime, state, Wi-Fi signal, free memory |
| `pong` | In answer to a `ping`. Not sent by the Switch Track 2.0.0 | The timestamp of the ping |
| `audio_list_response` | On request, audio module | The files of the card |
| `audio_status_update`, `audio_volume_update` | When the state changes, audio module | Playing, paused, stopped, current file, volume |

The firmware also knows how to read an `error` message from the server. No such message was found in the server code read for this page.

## Delays and disconnections

| Rule | Value | Where |
| --- | --- | --- |
| Time allowed to identify | 10 s | Server |
| Application `ping` | Every 6 s | Server |
| Time allowed to answer `pong` | 2 s | Server |
| Silence tolerated on the TCP link | 15 s | Server |
| WebSocket ping of the server | Every 30 s | Server |
| Reconnection after a drop | Every 5 s on the switch, every 3 s on the audio module | Firmware |

| The server closes the link with | Cause |
| --- | --- |
| `Identification timeout` | No `module_identify` within 10 s |
| `Missing credentials` | No ID or no secret |
| `Authentication failed` | Unknown ID or wrong secret |
| `Not authenticated` | A message sent before the identification |
| `Module ID mismatch - security violation` | A message carrying another ID than the authenticated one |
| `Invalid JSON` | A message that is not valid JSON |
| `New session` | The same module has connected again |
| `Server error`, code 1011 | An error on the server during the identification |

A link dropped for an unanswered `ping`, a TCP silence or a missed WebSocket ping is closed with no reason text.

## Encryption

The `SERVER_USE_SSL` setting chooses between `ws` and `wss`.

- On a local development network, `ws` on port 3000 is enough.
- In production, or as soon as the server can be reached from outside your home network, use `wss` on port 443. Without encryption, the secret of the module travels in the clear in every message.

## Your own integration

A team member said on Discord on 1 November 2025 that you may write your own interface or run your own firmware on the ESP32, while the software and the firmware of MicroCoaster stay proprietary, and that the boards will give access to the inputs, the outputs and the serial port of the ESP32.

To test without hardware, the Web App repository has a simulator of a switch, `sim/sim-switch-track.cjs`. It identifies itself, answers `ping` and accepts `switch_left` and `switch_right`. Its replies and its intervals differ from the firmware: telemetry set to every 5 s, reconnection after 3 s, a `command_response` with `success` and `duration` and no `status`, a `command_error` type for an unknown order, and `toggle`, `get_status` and `reset` in place of `get_position`.

## Running the server yourself

For development, the Web App can run on your machine. It needs Node.js and MySQL.

```bash
git clone https://github.com/Microcoaster/MicroCoasterWebApp.git
cd MicroCoasterWebApp
npm install
cp .env.example .env
```

Fill in `.env`, create the database with the SQL files of the `sql/` folder, then:

```bash
npm start
```

Read the `LICENCE` file of the repository first: the Web App is published as readable source under a proprietary licence. It lets the public read and study the code and report bugs. It forbids copying it, modifying it, reusing it in other projects and running it in production. This section is for the team.

## Common problems

| On the serial console or in the Web App | Cause | What to do |
| --- | --- | --- |
| The link closes about 10 s after it opens | The module never identified itself | Check that `module_identify` is sent as soon as the WebSocket opens |
| `Authentication failed` | Unknown ID or wrong secret | Check `MC_MODULE_ID` and `MC_MODULE_PASSWORD` in `include/env.h` |
| The module goes online and offline in a loop | It does not answer `ping` within 2 s. This is the case of the Switch Track 2.0.0 and of the LED test bench as they are | Answer each `ping` with a `pong` carrying the same timestamp |
| Orders are refused by the module | The module has not received `connected` yet | Wait for the identification, then send the order again |
| Nothing connects at all | Wrong address, port or `ws` against `wss` | Check `server_host`, `server_port` and `SERVER_USE_SSL` |

## Sources

- `MicroCoasterWebApp` repository, version 0.1.0, `websocket/esp-server.js`: identification, checks, ping, delays, closing causes. `sim/sim-switch-track.cjs`: the simulator.
- `Switch-Track` repository, `src/main.cpp`, version 2.0.0: messages, intervals, encryption setting. `ESP-32-led` repository, `src/main.cpp`: no `ping` handling.
- `Module-Audio` repository, `src/main.cpp`, version 0.0.0: audio messages and commands.
- `Smoke-Machine` repository, README, version 0.1.0-alpha: its own message shape.
- MicroCoaster Discord, open-discussion channel, message of a team member of 1 November 2025 (taken up in the forum): the right to write your own integration.
- `LICENCE` file of the repositories: what the public may and may not do with the code.
