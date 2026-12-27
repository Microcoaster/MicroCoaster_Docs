---
title: Launch Track
description: The launch module of MicroCoaster, driven by a toothed belt. How it works, the pins and settings of its firmware skeleton, its planned speed profile and where the project stands.
forum: propulsion
status: prototype
access: team
photo: t-launch
updated: 2026-12-27
---

:::note Prototype
The Launch Track is not on sale and has no release date. A first prototype works. Its firmware is a skeleton at version 0.1.0: the behaviour is written down, the working code is not.
:::

## How it works

A launch accelerates the train over a short length of track, in place of hauling it to the top of a lift. A motor drives a pulley, the pulley turns a toothed belt, and a catch car fixed to the belt takes hold of the train, carries it while accelerating, then lets it go.

::diagram launch

Everything rests on one question: is the catch car where the module thinks it is, and is it really carrying the train? An encoder on the pulley shaft answers both. It gives the speed of the belt, which lets the module follow the acceleration ramp, and the position of the catch car, which lets it be brought back home after each launch.

Three rules are written in the specification:

- no launch is decided by the module. It carries out an order of the server, which alone knows whether the track ahead is clear;
- the catch car must be at home before a train is accepted. Otherwise it latches in the wrong place, or not at all;
- a lasting gap between the speed asked and the speed measured means the catch car is slipping. Everything is cut, because pushing on wears the belt and ends up damaging the latch under the train.

## Specifications

| | |
| --- | --- |
| Drive | Toothed belt, chosen for a smooth acceleration |
| Directions | Both |
| Swing launch | Planned: the train goes back and forth to gain speed |
| Lengths | 500 mm, 1000 mm and 2500 mm have been mentioned |
| Noise | Slightly noisy. The team says the current design leaves almost no room for damping |
| Firmware | Skeleton 0.1.0, on an ESP32 |

### Settings of the skeleton

| Setting | Value | Role |
| --- | --- | --- |
| `LAUNCH_SPEED_PERCENT` | 85 | Speed at the end of the ramp |
| `RAMP_UP_MS` | 700 | Character of the launch: short and brutal, or long and gradual |
| `RAMP_DOWN_MS` | 900 | Slowdown of the belt after the release |
| `RETURN_SPEED_PERCENT` | 30 | Speed of the catch car on its way home |
| `SLIP_TOLERANCE_PERCENT` | 15 | Gap tolerated before slip is declared |
| `LAUNCH_TIMEOUT_MS` | 4000 | An exit never seen becomes a fault |
| `RETURN_TIMEOUT_MS` | 6000 | A home position never found becomes a fault |

::diagram launch-profile

:::todo Specifications of the Launch Track
The motor, its driver, the power supply, the top speed of the train, the dimensions, the price and the release date are not published.
:::

## Wiring and components

Pins of the firmware skeleton. The hardware is not final.

| Function | ESP32 pin |
| --- | --- |
| Motor PWM, belt speed | GPIO 25 |
| Motor direction | GPIO 26 |
| Motor enable | GPIO 27 |
| Encoder channel A, speed and position | GPIO 34 |
| Encoder channel B, direction of rotation | GPIO 35 |
| Catch car home sensor | GPIO 32 |
| Train presence sensor | GPIO 33 |
| Exit sensor | GPIO 36 |
| Ready LED, lit in the `LOADED` state | GPIO 2 |
| Fault LED | GPIO 4 |

## Compatibility and variants

The Launch Track has been announced as a module for the Legacy Series. It gives the train its energy in place of the [lift hill](/drive/lift-hill), or along the layout.

The [smoke prototype](/modules/smoke-machine) was built to fire at the moment of a launch.

:::todo Kits the launch fits
Which kits the launch fits, and how it joins the track, have not been published.
:::

## Using it

The launch is one of the modules the [Web App](/app/modules) already shows: a Launch button, a direction, a speed and a duration. It can be placed in a [timeline](/app/timelines), for example to fire a few seconds after the station.

The firmware skeleton does not define its commands yet, so these controls do nothing today.

## Common problems

No launch is in the hands of owners, so no fault has been reported. The specification names the faults it will detect.

| Fault | What the module will do |
| --- | --- |
| The belt slips by more than 15 % for a lasting time | Cut everything and go to `FAULT` |
| The exit sensor sees no train within 4 s | Go to `FAULT` |
| The catch car does not find its home within 6 s | Go to `FAULT` |
| The launch lacks bite, or the catch car slips | Lengthen `RAMP_UP_MS`. It is the first setting to revisit |

## Sources

- `Launch-Track` repository, `src/main.cpp` and README, version 0.1.0: principle, pins, states, settings, rules.
- MicroCoaster forum, Propulsion section: the toothed belt, both directions and the noise, September 2025; the swing launch and the first prototype, October 2025.
- `MicroCoasterWebApp` repository, version 0.1.0: the controls of the interface.
