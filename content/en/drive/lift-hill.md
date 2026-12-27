---
title: Lift hill
description: How the chain lift works and is powered, how many segments to use and at what angle, what to do when the chain jams or lets the train go, and what the connected lift will add.
forum: propulsion
photo: lifthill
updated: 2026-12-27
---

## How it works

The lift unit drives a chain that runs in a groove above and below the lift segments. Some links carry a hook. The hook catches the chain dog under the train and carries it to the top, where the crest lets the train go.

A potentiometer on the lift unit sets the speed of the chain. More chain speed gives the whole layout more speed.

The lift sold with the kits has no link to the Web App. The connected version is described [further down](#smart-lift-hill).

## Specifications

| | |
| --- | --- |
| Power | One 18650 lithium cell, 3.7 V, or a USB-C cable. Both work |
| Cell | Not included. See [Batteries and power](/drive/batteries) |
| Chain speed | Adjustable on the lift unit |
| Track used by the lift | 500 mm, out of the 4000 mm the team quotes for a Legacy layout with a track extension |
| Chain | Hook links and flat links. No tensioner |
| Screws of the lift segments | M2x4 |

:::todo Motor and dimensions of the lift
The voltage and current of the motor, the length of each segment, the height gained per segment and the official maximum angle are not published. Owners quote 45 to 50 degrees as the limit given by the instructions.
:::

## Wiring and components

The lift has no wiring to do: the cell goes into the lift unit, or a USB-C cable is plugged into it.

Its parts, each with its sheet in the catalogue:

- the three segments of the Legacy Series: [Lift-Segment-A](part:legacy-lift-segment-a), [Lift-Segment-B](part:legacy-lift-segment-b) and [Lift-Segment-C](part:legacy-lift-segment-c), each sold with its chain links;
- a small bracket listed with the lift segments in the manual: [Lift end bracket](part:legacy-lift-top);
- the optional catwalk: [Catwalk for Lift-Hill](part:legacy-lift-catwalk).

Fitting the chain is [step 12 of the manual](/legacy/manual-chain).

## Compatibility and variants

| Setup | What the team says |
| --- | --- |
| 1 segment at a little over 20 degrees | Enough for a small demonstration layout |
| 2 Lift-Segment-B | The recommended minimum, as on the Legacy Kit |
| 3 segments at 35 degrees | The best setup |
| 5 segments | Works, the speed is not fully used |

- Length matters more than height.
- The block of segments can be tilted as a whole.
- Without the curved segments at the bottom and at the top, the lift can be set quite steep. Too steep, and the train needs the curve at the top to leave the chain.
- The crest helps the train a lot.
- Each added segment takes a little of the rail of the kit.

The [Height-Expansion](part:legacy-height-expansion) adds one segment with its chain and the supports to raise the lift.

Two segments joined into a vertical lift: the team has tried it and it works. No parts list or method has been published.

The Founders Edition has its own lift segments, listed in the [parts catalogue](/parts). Whether they can be mixed with Legacy segments is covered in [Generations](/start/generations).

## Using it

### Setting the speed

Turn the potentiometer of the lift unit. Start low, run the train, and raise the speed until the train finishes the lap.

### Adding a segment

Each lift segment comes with its links. The chain has no tensioner, so the number of links must match the number of segments exactly.

## Common problems

### The chain jams

Do not force it. Unhook the chain, take the lift apart and look for remains in the chain channels. A toothbrush cleans the channel where the links feed in. Some owners add a very small amount of silicone spray.

### The chain does not grab the train

1. Check the hook under the train, and that no wheel has popped out.
2. Squeeze the rail so that it sits fully on the lift. This fixes most cases.
3. If one section of track is the cause, move it further back in the layout.
4. A loose ball joint on the train has the same effect: see [The train](/legacy/train).

### The train stalls at the foot of the lift

This is known on every set. The train needs enough speed to jump onto the straight segment. Until then, help it with a finger.

Three fixes have been announced by the team: a chain with as many hook links as flat links, a short straight segment before the first slope, and a larger chain dog under the train.

:::todo Have the fixes shipped?
It has not been confirmed whether these three fixes are delivered with current orders.
:::

### The train cannot leave the top

The lift is too steep for the transition. Use the crest segment, or lower the angle.

### The train does not come back to the lift

The train loses too much speed before the end of the lap. The team's answer is a carefully shaped track, which keeps energy and speed. Owners add two things: rework the banking of the lower sections, which was the cause in the case discussed on the forum, and loosen the [brake run](/drive/brake-run) so that the train just reaches the chain.

### Coaches come apart on the lift

Check that the lift segments are screwed with M2x4 fasteners and not M2x5.

## Smart lift hill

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

:::todo Smart lift hill
The motor, its driver, its supply, the sensors and the release date are not published. The speed loop, the stall detection and the telemetry are not written yet.
:::

## Sources

- MicroCoaster forum, Propulsion section: answers of the team between May 2024 and February 2026 on the cell, the segments, the angle, the chain and the stall at the foot of the lift. Advice of owners is given as such.
- Legacy Kit manual: the chain, its fitting and the screws of the lift segments.
- `Lift-Hill` repository, `src/main.cpp` and README, version 0.1.0: pins, states, settings and rules of the connected lift.
- Parts catalogue of this site, from the official shop: the segments and the expansions.
