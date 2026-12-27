---
title: Smart lift hill
description: The connected lift under development: what it drives, its pins, its settings and the rules of its specification.
forum: propulsion
access: team
status: prototype
updated: 2026-12-27
---

A connected version of the lift, driven from the Web App, is being developed. It drives the chain motor, watches the real speed and detects the arrival at the top.

::diagram lift

### Pins of the skeleton

| Function | ESP32 pin |
| --- | --- |
| Motor PWM, chain speed | GPIO 25 |
| Motor direction | GPIO 26 |
| Motor enable | GPIO 27 |
| Hall sensor, one pulse per turn of the shaft | GPIO 34 |
| Bottom sensor, train at the foot | GPIO 35 |
| Crest sensor, train at the top | GPIO 32 |
| Running LED | GPIO 2 |
| Fault LED | GPIO 4 |

### Settings of the skeleton

| Setting | Value | Role |
| --- | --- | --- |
| `LIFT_SPEED_PERCENT` | 60 | Climbing speed. Too low and the chain slips under load |
| `RAMP_MS` | 500 | Length of the start and stop ramps. A sharp start slaps the chain |
| `STALL_TIMEOUT_MS` | 800 | Silence of the Hall sensor tolerated before a stall is declared |
| `LIFT_TIMEOUT_MS` | 20 000 | Longest climb before a fault |

### Rules written in the specification

- The anti-rollback is mechanical. The firmware watches it and never replaces it.
- A loss of the link during a climb does not cut the motor. The climb finishes, then the module waits. A train stopped on the slope would roll back.

## Sources

- `Lift-Hill` repository, `src/main.cpp` and README, version 0.1.0: pins, states, settings and rules of the connected lift.
