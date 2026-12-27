---
title: LED
description: Lighting on a MicroCoaster layout. What exists today, what has only been announced, and what not to confuse it with.
forum: effets
status: soon
updated: 2026-12-27
---

## How it works

Nothing is specified. Light has been announced as one of the effects planned with the station, next to sound and smoke.

## Specifications

None is published: no voltage, no type of LED, no pin, no firmware repository.

## Compatibility and variants

The Web App 0.1.0 holds the label texts Light Switch and Light Status, and a module type Light FX recognised by the ID suffix `LFX`. No control is displayed.

A project named LED exists among the firmware. It is a test bench for the [Switch Track](/modules/switch-track#testing-without-the-mechanics), where two LEDs replace the actuator. It is not a lighting module.

## Using it

In the meantime, owners light their layouts with their own LEDs, along the lift for example. Show yours and ask how others did it in the Effects forum, linked at the bottom of this page.

## Sources

- MicroCoaster Discord, open-discussion channel (taken up in the forum, Effects section): light named among the planned effects, 2 August 2025. A member's lights along the chain lift, January 2025.
- `MicroCoasterWebApp` repository, version 0.1.0: the Light Switch and Light Status labels, the Light FX type.
- `ESP-32-led` repository, README: the test bench.
