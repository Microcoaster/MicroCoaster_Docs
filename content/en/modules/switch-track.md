---
title: Switch Track
description: The motorised switch of MicroCoaster. How it moves, how the development version is wired, the commands it understands and its known limits.
forum: switch-track
status: paused
photo: switch
updated: 2026-12-27
---

:::note Paused
The Switch Track project has been paused since February 2026. The models are ready, and the team has said it will come back to it. It is not on sale.
:::

## How it works

An electric actuator moves a movable section of track to the left or to the right. On the 3D views of the module, a table carries a straight section and a curved section side by side, and the actuator slides it under the fixed track. Two LEDs show the position. The order comes from the [Web App](/app/modules), through the server.

The module decides nothing. The server alone knows whether the track ahead is clear and whether the switch may move.

::diagram switch

What the firmware does when an order arrives:

1. It puts both inputs of the motor driver at 0 and waits 10 ms, so that the direction never reverses under current.
2. It puts one input at 1. The driver feeds the actuator in that direction.
3. It waits 1.1 s, then puts both inputs back at 0. The actuator is left free, without current.
4. It lights the LED of the new position and answers the server.

The position is sent to the server when the module connects, with every reply and with every heartbeat.

:::warning The position is not measured
The firmware has no position sensor. Once the 1.1 s have passed it announces the position it was asked for, whether the section has moved or not. The README of the repository says the module checks that the position is reached. The code of version 2.0.0 does not. If the track is jammed, the Web App shows a position the layout does not have.
:::

## Specifications

| | |
| --- | --- |
| Firmware | 2.0.0, built for an ESP32 development board (`esp32dev`) |
| Motor driver | DRV8871, an H-bridge with current limiting and thermal protection |
| Run time of the actuator | 1.1 s per move, fixed in the firmware |
| Dead time around a change of direction | 10 ms |
| Positions | `left` and `right` |
| Link | Wi-Fi, then a WebSocket to the server |
| Serial console | 115 200 baud |
| Module ID | Of the form `MC-0001-ST` |

:::todo Mechanical data of the switch
The dimensions of the switch, the reference of the actuator, its stroke, its voltage and the power supply of the development version are not published.
:::

## Wiring and components

| Function | ESP32 pin | Level |
| --- | --- | --- |
| Driver input IN1 | GPIO 21 | 1 moves towards the right |
| Driver input IN2 | GPIO 22 | 1 moves towards the left |
| Left LED | GPIO 2 | 1 lights it |
| Right LED | GPIO 4 | 1 lights it |
| Button of the Wi-Fi setup | GPIO 0 | See [Wi-Fi setup](/firmware/wifi-setup#changing-network) |

The DRV8871 reverses the polarity across the actuator to move it one way or the other. With both inputs at 0 it lets the actuator coast. Its current limiting and its thermal protection keep the actuator from damage if the track is jammed.

The README names the left position the diverging route and the right position the straight route.

When the link to the server drops, both LEDs go out.

## Compatibility and variants

Three things carry the name Switch Track. They do not share the same pins.

| | Development version | [Switch Track board v1.0](/modules/switch-track-board) | LED test bench |
| --- | --- | --- | --- |
| State | Firmware 2.0.0 works | Designed, not manufactured | Works |
| Driver | DRV8871 | DRV8876 | None |
| Driver pins | GPIO 21 and 22 | IO25 and IO26 | None |
| Position LEDs | GPIO 2 and 4, lit at 1 | IO13 and IO33, lit at 0 | GPIO 2 and 4 |
| End of travel | Fixed time of 1.1 s | Planned from the measured current | None |
| Train sensors | None | Two inputs | None |

The firmware 2.0.0 cannot run on the board v1.0 as it is: on that board GPIO 2 authorises the charge of the cells.

A transfer track, which slides a whole section sideways, has been discussed by the team. It is an idea, not a project.

:::todo Kits the switch fits
Which kits and which track the switch fits has not been published.
:::

## Using it

### Commands

| Command | Also accepted | Effect |
| --- | --- | --- |
| `switch_left` | `left`, `switch_to_A` | Runs the actuator towards the left for 1.1 s |
| `switch_right` | `right`, `switch_to_B` | Runs the actuator towards the right for 1.1 s |
| `get_position` | | Reports the position without moving |

The module answers every command.

```json
{
  "type": "command_response",
  "moduleId": "MC-0001-ST",
  "password": "<module secret>",
  "command": "switch_left",
  "status": "success",
  "position": "left"
}
```

An order the module does not know gets the status `unknown_command`. The full exchange is on the [Protocol](/firmware/protocol) page.

### In the Web App

The switch appears with two buttons, Switch Left and Switch Right, and its position. It can be placed in a [timeline](/app/timelines). To add it to your account, see [Adding and controlling modules](/app/modules).

### Testing without the mechanics

A test bench exists: the same firmware with the motor part removed, where the two LEDs stand in for the actuator. It needs an ESP32 DevKit, a breadboard, two LEDs and one current-limiting resistor per LED, on GPIO 2 and GPIO 4.

Use it to check the whole chain between the Web App and a module before any actuator is wired. If the LEDs change at the right moment, the problem is not in the network.

The Web App repository also has a simulator, `sim/sim-switch-track.cjs`, which behaves like a switch with no hardware at all.

## Common problems

### The Web App shows a position the switch does not have

The position is assumed, not measured. Free the track, then send the order again: the firmware runs the actuator for 1.1 s on every order, even towards the position it believes it has.

### Both LEDs are off

The module has lost its link to the server. Check the Wi-Fi and the server address, then read the serial console at 115 200 baud.

### An order has no effect

The firmware refuses orders until the server has accepted its identification. On the console the line says the module is not authenticated. Check the module ID and the module secret in `include/env.h`.

:::todo Ping from the server
The server sends a `ping` every 6 s and drops a module that does not answer `pong` within 2 s. The firmware of the Switch Track repository does not answer it, while the copy kept in the Web App repository does. Which of the two is the reference has to be confirmed by the team.
:::

For anything else, ask in the Switch Track forum, linked at the bottom of this page.

## Sources

- `Switch-Track` repository, `src/main.cpp`, `platformio.ini` and README, version 2.0.0: pins, timings, commands, replies.
- `ESP-32-led` repository, README: the test bench.
- `MicroCoasterWebApp` repository, version 0.1.0: `websocket/esp-server.js` for the ping, `esp/switch-track.cpp` and `sim/sim-switch-track.cjs`.
- Technical manual of the Switch Track board v1.0, reference MC-ST-MAN-001 revision A: the column of the board.
- MicroCoaster forum, Switch Track section: the pause of the project, announced in February 2026, and the transfer track idea, August 2025.
