---
title: Batteries and power
description: Which cell the lift takes, the capacity the team recommends, running on USB-C, what the modules need, and the basic precautions with lithium cells.
forum: propulsion
updated: 2026-12-27
---

## How it works

Two things need power on a layout: the lift unit of the kit, and the connected modules. They do not take the same cells and do not follow the same rules.

## Specifications

### The lift unit

| | |
| --- | --- |
| Cell | One 18650 lithium cell, 3.7 V |
| Capacity | 3000 to 3500 mAh is ideal. The team uses 3300 mAh |
| Alternative | A USB-C cable, without any cell |
| Included | No. The cell is bought separately |
| Charging | The Lift-Unit-2 has a charging chip: the cell charges in the lift unit through its USB-C port |

The team's advice is to buy a good cell, which will also serve for future builds.

:::todo Charging and battery life
Charging time, running time on one charge, and whether the cell must be protected or unprotected are not published. Neither are the motor's voltage and current, nor what the USB-C port asks from a charger.
:::

### The modules

| Module | Power | State |
| --- | --- | --- |
| [Switch Track board v1.0](/modules/switch-track-board#power) | USB-C at 5 V, and two 18650 cells in series that the board charges itself | Design values, board not built |
| [Smoke Machine](/modules/smoke-machine) | The machine has its own supply. The ESP32 only switches it | Not published |
| Other modules | | Not published |

## Compatibility and variants

The lift unit and the Switch Track board both take 18650 cells, but not the same kind and not the same number.

| | Lift unit | Switch Track board v1.0 |
| --- | --- | --- |
| Number of cells | One | Two, in series, head to tail |
| Protection circuit in the cell | Not specified | Without. The board has its own protection |
| Matching | | Same model, same state of charge, each above 3.0 V when inserted |

## Using it

These rules hold for any lithium cell.

- Do not use a cell that is dented, swollen, or whose wrapper is torn.
- Respect the polarity marked in the holder.
- Do not leave a cell charging unattended, and do not charge it on something that burns.
- Do not carry loose cells in a pocket or a bag with metal objects.
- Take used cells to a collection point.

The Switch Track board has stricter rules: read [its safety section](/modules/switch-track-board#safety) before fitting cells.

## Common problems

### The lift does not turn

Check the direction of the cell in its holder and its charge, then try with a USB-C cable alone. If the lift turns on USB, the cell is the cause.

For anything else, ask in the Propulsion forum, linked at the bottom of this page.

## Sources

- MicroCoaster forum, Propulsion section: the 18650 cell, the advised capacity and running on USB, September and November 2025. The cell not being included is confirmed by owners and by the shop.
- Technical manual of the Switch Track board v1.0, reference MC-ST-MAN-001 revision A: the cells of the board.
- `Smoke-Machine` repository, README: the separate supply of the machine.
