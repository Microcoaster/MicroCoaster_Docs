---
title: Smoke Machine
description: The smoke effect module. How it is driven, its wiring, the limit that protects the heater, its commands and what is still missing.
forum: effets
status: spec
updated: 2026-12-27
---

:::note Specification
A smoke prototype works, built for launch coasters. The module described here is at version 0.1.0-alpha: its specification, its wiring and its protocol are settled, its firmware is still to be written.
:::

## How it works

An ESP32 switches a miniature smoke machine through a MOSFET. The machine has its own heater and its own fan, so the module drives a single line.

::diagram smoke

The logic has two states.

| State | Meaning |
| --- | --- |
| `READY` | Waiting for an order |
| `SMOKING` | Smoking for the set duration, then back to `READY` |

A cycle cannot last more than 15 seconds. This limit is the only protection handled by the module, and it matters: a heater left on by a lost order or a dropped link would heat without limit. The server may ask for less, never for more.

The module handles no other timing. If a pause is needed between two puffs, the server imposes it.

## Specifications

| | |
| --- | --- |
| Version | 0.1.0-alpha, specification only |
| Control line | GPIO 18, to the gate of the MOSFET |
| Longest cycle | 15 000 ms, the `HEATER_MAX_ON_MS` setting |
| Cycle duration | Set in seconds, by command |
| Serial console | 115 200 baud |

:::todo Smoke machine hardware
The model of the smoke machine, its voltage, its current, the fluid it takes, the reference of the MOSFET and the dimensions of the module are not published.
:::

## Wiring and components

| From | To |
| --- | --- |
| ESP32, GPIO 18 | Gate of the N-channel MOSFET |
| MOSFET, drain | Negative terminal of the smoke machine |
| MOSFET, source | Ground |
| Smoke machine, positive terminal | Its own power supply |
| Ground of the ESP32, of the MOSFET and of the machine supply | Joined together |

The ESP32 gives no power to the machine. It only switches it.

:::warning Sizing the MOSFET
The MOSFET must be sized for the real current of the smoke machine, and its heat dissipation checked.
:::

## Compatibility and variants

The prototype was built for launch coasters, to fire at the moment of the launch. See [Launch Track](/drive/launch-track).

Two points keep the module from working with the Web App as it is today:

- its messages do not have the shape used by the other modules. The specification uses a `cmd` field, while the server sends a `type` and a `data.command`. See [Protocol](/firmware/protocol#commands-of-each-module);
- the form that adds a module to an account only accepts IDs ending in `ST` or `AP`.

:::todo Smoke module and the Web App
Which side will change, the specification of the module or the server, has not been decided in the files read.
:::

## Using it

### Commands

On the serial console:

```
status          current state, time remaining, maximum duration
setdur 10       sets the duration of a cycle, in seconds
smoke           triggers a cycle if the state is READY
```

Over WebSocket, in JSON:

```json
{ "cmd": "STATUS" }
{ "cmd": "SET_DURATION", "s": 10 }
{ "cmd": "SMOKE" }
```

Replies:

```json
{ "ok": true, "state": "READY",   "duration_s": 10 }
{ "ok": true, "state": "SMOKING", "remaining_ms": 9800 }
```

### In the Web App

The interface already has the controls of a smoke machine: a Heater Ready indicator, a duration setting and a Smoke button. A smoke step can be placed in a [timeline](/app/timelines), for example at the moment of a launch.

### Building the firmware

The repository builds with PlatformIO like the other modules: see [Building and flashing](/firmware/flashing). Today it only holds the settings file.

## Common problems

No firmware runs yet, so no fault has been reported. The specification answers two risks in advance.

| Risk | Answer of the specification |
| --- | --- |
| An order is lost or the link drops while the heater is on | The heater is cut after 15 s at most, by the module alone |
| The MOSFET heats | Size it for the real current of the machine and check its dissipation |

:::todo Safety advice for smoke
Ventilation, fluid, distance from the track and the trains: no safety advice for use has been published.
:::

## Sources

- `Smoke-Machine` repository, README and `include/config.h`, version 0.1.0-alpha: wiring, states, limit, commands.
- `MicroCoasterWebApp` repository, version 0.1.0: the controls of the interface and the accepted module IDs.
- MicroCoaster forum, Effects section, September 2025: the working smoke prototype, made for launch coasters.
