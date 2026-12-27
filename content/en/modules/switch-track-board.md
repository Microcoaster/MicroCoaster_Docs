---
title: Switch Track board v1.0
nav: Switch Track board
description: The control board of the switch. Power chain, electrical values, connectors, test points, ESP32 pins, compatible sensors and safety rules, from its technical manual.
forum: switch-track
status: prototype
photo: t-pcb
updated: 2026-12-27
---

:::warning Designed, not manufactured
The Switch Track board v1.0 has been designed and reviewed. No board has been built yet. Every value on this page is a design value, calculated from the schematic and the component datasheets. None has been measured.
:::

## How it works

The board drives a track switch through a two-wire electric linear actuator that has its own limit switches. It runs on two 18650 cells that it charges itself through its USB-C socket, or directly on USB. An ESP32 handles the control, the monitoring of the cells and the Wi-Fi link.

::diagram board-power

### Power

When USB is plugged in, the board runs on USB and charges the cells. Without USB it switches to the cells, without interruption. The selector does this by itself, and USB has priority.

The OFF / ON switch stops the 3.3 V regulator and the electronic fuse on the cell side. The charger and the USB side stay live as long as USB is plugged in.

On USB alone the actuator gets about 4.8 V and moves more slowly.

### Why charging needs the firmware

The charger only sees the total voltage of the two cells. It cannot see one empty cell next to a full one. The ESP32 measures each cell and gives the authorisation to charge, through two independent lines that are both blocked by default.

| IO17 | IO2 | Charge | Charger indicator on IO21 |
| --- | --- | --- | --- |
| 0 | 0 | Blocked | Never steady at 0 |
| 1 | 0 | Blocked, suspended | Blinks |
| 0 | 1 | Blocked, charger stopped | Steady at 1 |
| 1 | 1 | Authorised | At 0 while charging |

With the ESP32 off, in reset, being programmed, or with the switch on OFF, both lines are at 0 and charging is impossible. No single component failure allows an unattended charge.

One consequence: after the cells are inserted, or after a safety cut, the protection stays open and the board does not start on cells alone. Plug in the USB with the switch on ON. A board whose ESP32 has never been programmed cannot wake the protection.

## Specifications

| | |
| --- | --- |
| Microcontroller | ESP32-WROOM-32E, 8 MB flash, 2.4 GHz Wi-Fi, built-in antenna |
| Power | USB-C 5 V without power negotiation, and two 18650 cells in series, 6.0 to 8.4 V |
| Charging | Built-in boost charger, protection, balancing, temperature probe, double authorisation by the ESP32 |
| Actuator output | H-bridge, both directions, 1.1 A maximum, current measurement |
| Inputs | 1 button on the board, 2 remote buttons, 2 train sensors |
| Indicators | 7 LEDs |
| Programming | USB-C, CP2102N USB to serial converter, automatic upload mode |
| Circuit board | 100 × 60 mm, 4 layers, 1.6 mm thick, 189 components |
| Mounting | 4 holes for M3 screws |

### Electrical values

| Parameter | Min | Typical | Max | Note |
| --- | --- | --- | --- | --- |
| USB input voltage | 4.75 V | 5.0 V | 5.25 V | A charger or port able to give 2 A is advised |
| Charger input current | | | 0.93 A | |
| Cell voltage, two in series | 6.0 V | 7.4 V | 8.4 V | |
| Start threshold on cells | 6.27 V | 6.65 V | 7.04 V | Depends on the board |
| BUS voltage | 4.5 V | | 8.4 V | About 4.8 V on USB, cell voltage otherwise |
| Current limit of the selector | | 2.2 A | | |
| Electronic fuse, cell side | | 2 A | | |
| 3.3 V rail | 3.2 V | 3.3 V | 3.45 V | Acceptance range of the test sheet |
| Standby, switch on OFF | 50 µA | | 70 µA | Taken from the cells, about 40 mAh per month |

| Charging | Value |
| --- | --- |
| End of charge | 8.4 V, that is 4.2 V per cell |
| Charge current on the cell side | About 0.5 A, to be confirmed |
| Full charge | 5 to 6 hours, estimated |
| Charging allowed | Between 2 and 45 °C, measured near the cells |
| Reduced current | Below 8 °C |
| Charge voltage limited to 4.0 V per cell | Above 33 °C |

| Actuator output | Value |
| --- | --- |
| Output voltage | The BUS voltage: up to 8.4 V on cells, about 4.8 V on USB |
| Average voltage to apply | 6 V, to be limited by the firmware with PWM |
| Current limit | 1.1 A |
| Current measurement | 2.2 V per amp, on IO36 |

| Sensor inputs | Value |
| --- | --- |
| Type | Contact to ground, pulled up to 3.3 V by 47 kΩ, active at 0 |
| Filter | About 0.5 ms |
| Voltage tolerated by mistake on a signal wire | 8.4 V, without damage |
| Supply for the sensors, 3V pin | 2.9 to 3.1 V, 60 mA in total |

### Dimensions

::diagram board-map

| | |
| --- | --- |
| Board | 100 × 60 mm, 1.6 mm thick, rounded corners |
| Mounting holes | Four, for M3 screws, at 4 mm from the left and right edges and 3.5 mm from the top and bottom edges |
| Antenna | Sticks out 6 mm past the left edge, on purpose. Keep metal and cables away from it |
| Height under the board | 14.9 mm for the cell holders. Use taller spacers |

## Wiring and components

The connectors are on the top edge, openings facing out.

The render of the board shows French engravings: BOUTONS, DETECTEUR 1, DETECTEUR 2, VERIN, ARRET and MARCHE, ALIM. The text of this page names them in English: BUTTONS, SENSOR 1, SENSOR 2, ACTUATOR, OFF and ON, POWER.

| Marking | Type | Use |
| --- | --- | --- |
| USB1 | USB-C | 5 V power, charging, programming. A data cable is required to program |
| J2 BOUTONS | JST XH, 4 contacts, 2.5 mm pitch | Two remote buttons, A and B |
| J3 DETECTEUR 1, J4 DETECTEUR 2 | Screw terminals, 3 contacts, 3.5 mm pitch | Train sensors |
| J1 VERIN | Screw terminal, 2 contacts, 5 mm pitch | The linear actuator |
| BT1, BT2 | Underneath | One 18650 cell each, head to tail |

### BUTTONS

| Marking | Function | ESP32 pin |
| --- | --- | --- |
| B | Remote button B, contact to G | IO19 |
| A | Remote button A, contact to G | IO18 |
| 3V | Protected output of about 3 V, for a button light for example | |
| G | Ground | |

### SENSOR 1 and SENSOR 2

| Marking | Function | ESP32 pin |
| --- | --- | --- |
| S | Sensor signal, active at 0 | IO14 for SENSOR 1, IO5 for SENSOR 2 |
| 3V | Sensor supply, about 3 V | |
| G | Ground | |

### ACTUATOR

The left terminal is the OUT2 output of the H-bridge, the right terminal is OUT1. To reverse the direction of travel, swap the two wires or change it in the firmware.

### Controls and lights

| Marking | Function |
| --- | --- |
| ARRET MARCHE | Main slide switch. On OFF the 3.3 V is cut, the ESP32 is stopped and charging is impossible |
| AIG, the rest is hidden on the render | Local button that moves the switch, read on IO4. Named SWITCH on this page |
| RESET | Restarts the ESP32 |
| BOOT | Upload mode. Not needed in normal use, the change to upload mode is automatic |

The seven LEDs are on the bottom edge, from left to right. The five LEDs driven by the ESP32 light when their pin is at 0.

| LED | Colour | Driven by | Meaning |
| --- | --- | --- | --- |
| ALIM | White | The 3.3 V rail | Board powered, switch on ON |
| CHARGE | Red | The charger | Steady: charging. Off: charge finished, no USB, or charge not authorised. Blinking: charge suspended, or fault. To be confirmed on a board |
| WIFI | Green | IO22 | To be defined by the firmware |
| TRAIN | White | IO23 | To be defined by the firmware |
| ERR | Red | IO15 | Fault: cell too low, inconsistent measurement, actuator fault |
| LEFT | Green | IO13 | Switch to the left |
| RIGHT | Yellow | IO33 | Switch to the right |

### Test points

Bare round pads on the top side, with the name engraved next to each. Their positions are on the drawing above.

| Marking | Signal | Expected value |
| --- | --- | --- |
| GND | Ground, reference of every measurement | 0 V |
| USB | 5 V of the USB-C socket | 4.75 to 5.25 V |
| BUS | General supply | 4.5 to 5.25 V on USB, cell voltage otherwise |
| 3V3 | Supply of the ESP32 | 3.2 to 3.45 V |
| VBAT | Cells, after the fuses and the reverse protection | 6.0 to 8.4 V |
| SYS | System output of the charger | Not given |
| B+ | Plus of the upper cell, no fuse | Not given |
| MID | Middle point of the two cells, no fuse | Half of the total voltage |
| B- | Minus of the lower cell, before the protection | About 0 V with the protection closed |
| EN | Reset of the ESP32 | 3.3 V when running |

:::danger B+, MID and B- have no fuse
These three points are wired straight to the cells. A short between two of them is limited by nothing, and B- and MID are only 4 mm apart. With cells in place, never use the ohmmeter on the board and never touch two test points with the same probe.
:::

### ESP32 pins

For those who write firmware for the board.

| Pin | Direction | Function |
| --- | --- | --- |
| IO25, IO26 | Output | H-bridge inputs IN1 and IN2, PWM |
| IO27 | Output | H-bridge wake-up. 1 during a move only |
| IO36 | Measure | Actuator current, 2.2 V per amp |
| IO34 | Input | H-bridge fault, 0 = fault |
| IO17 | Output | First charge authorisation, 1 = authorised |
| IO2 | Output | Second charge authorisation, 1 = authorised |
| IO21 | Input | Charger indicator, 0 = charging |
| IO39 | Measure | Total cell voltage, divided by 5.545 |
| IO32 | Measure | Lower cell voltage, divided by 2 |
| IO35 | Input | Source in use, 1 = USB, 0 = cells |
| IO16 | Input | Electronic fuse fault, 0 = fault |
| IO4 | Input | SWITCH button, 0 = pressed |
| IO18, IO19 | Input | Remote buttons A and B, 0 = pressed |
| IO14, IO5 | Input | Sensors 1 and 2, 0 = active |
| IO22, IO23, IO15, IO13, IO33 | Output | LEDs WIFI, TRAIN, ERR, LEFT, RIGHT, lit at 0 |
| IO0 | Input | BOOT button, upload mode |
| IO1, IO3 | | Serial link to the CP2102N, 115 200 baud |

Pins with constraints:

- IO12: do not use. It sets the voltage of the flash memory at start-up.
- IO2: must stay at 0 at start-up for the upload. Do not use `LED_BUILTIN`, often tied to IO2.
- IO17: do not use the second serial port or PSRAM, which take this pin.
- IO34, IO35, IO36, IO39: inputs only, with no internal pull-up.
- IO15: read at start-up. The ERR LED holds it at 1, the expected level.

### Main components

| Mark | Reference | Function |
| --- | --- | --- |
| U1 | ESP32-WROOM-32E-N8 | Wi-Fi microcontroller |
| U101 | BQ25886 | Boost charger for two cells in series |
| U20 | HY2120 | Protection of two cells in series |
| U102, U103 | HY2213 | Balancer, one per cell |
| U3 | TPS2121 | Source selector |
| U7 | TPS259571 | Electronic fuse |
| U4 | TPS62130 | 3.3 V switching regulator |
| U10 | DRV8876 | H-bridge |
| U9 | CP2102N | USB to serial converter |
| RT101 | 10 kΩ probe | Temperature of the cells |

The full bill of materials has 87 references.

## Compatibility and variants

| | Compatible | Not compatible |
| --- | --- | --- |
| Actuator | Two-wire linear actuator, 6 V, with internal limit switches, 1.1 A at most | |
| Sensors | Reed switch between S and G. Hall effect sensor that works from 2.7 V with an open collector output, such as the DRV5013, DRV5023 or DRV5032 | Sensors made for 5 V, such as the 3144 or the KY-003 module |
| Cells | Two 18650 without built-in protection circuit, same model, same state of charge | Cells below 3.0 V when inserted |
| USB supply | A charger or port able to give 2 A | A port limited to 0.5 A may drop out during the charge |

The firmware of the [development version](/modules/switch-track) does not run on this board as it is. The driver, the pins and the logic level of the LEDs are different, and GPIO 2 has another job here.

## Using it

### Safety

The board carries two lithium cells in series, up to 8.4 V and several amps in a short circuit.

- Respect the + and − marks at the bottom of each holder. A reversed cell does not damage the board, but it discharges slowly and the charge stays blocked.
- Put nothing metallic under the board. The cell holders and their contacts are underneath.
- Never leave the board charging unattended as long as the final charge management firmware is not written and validated.
- If a cell heats up, swells or smells: unplug the USB, take the cells out with an insulated tool, and put them outside on a surface that does not burn.
- The ACTUATOR terminal delivers up to 8.4 V and 1.1 A. Never connect a sensor to it, and never connect the actuator to the SENSOR terminals.
- The board is a hobby prototype. It has passed no electromagnetic compatibility test and no standardised safety test.

### Bringing a board up

The full procedure is the test sheet of the repository. It takes about 45 minutes per board and must be followed in order.

| Part | Setup | What is checked |
| --- | --- | --- |
| 1 | Board alone | Visual inspection, no short circuit, continuity of the holders |
| 2 | USB, no cells | 5 V, BUS, 3.3 V, heating, serial port |
| 3 | Test firmware | Upload, LEDs, buttons, sensors, sensor supply |
| 4 | Cells in place | Direction and voltage of each cell, wake-up of the protection, calibration readings |
| 5 | USB and cells | The two charge locks, one by one |
| 6 | USB and cells | Real charge for 10 seconds, then the locks again |
| 7 | Cells alone | Automatic change from USB to cells |
| 8 | Actuator connected | Both directions, current, stop at the end of travel |

You need a multimeter, a USB-C data cable, a 5 V 2 A USB charger, a computer with the Arduino environment, and two cells between 3.6 and 3.9 V.

### What the firmware must respect

The final firmware is not written. The repository only holds a test firmware, which has not run on any board.

- Average voltage on the actuator limited to 6 V by PWM, and IO27 at 1 during a move only.
- End of travel detected when the current stays under 50 mA for 50 ms, with a maximum duration per move.
- On cells, no move if the total voltage is under 7.0 V.
- Every input is active at 0 and must be filtered: ignore pulses shorter than 1 ms.
- IO17 and IO2 at 0 from start-up, and never at 1 without USB.
- Charge authorised only if each cell is at 3.0 V or more. Stopped when a cell reaches 4.20 V at rest, resumed under 4.15 V. Limited to 12 hours in total.
- A cell under 2.5 V, or an inconsistent measurement: no charge, ERR LED.
- A cell measurement is only valid with the charge stopped for 1 s and the actuator at rest. Calibrate once per board with a multimeter.

### Storage

With the switch on OFF the cells still supply 50 to 70 µA. For storage over several months, take the cells out or recharge them every six months.

## Common problems

No board exists, so no fault has been observed. These are the limits the manual already knows.

| Situation | Cause | What to do |
| --- | --- | --- |
| The board does not start on cells after they are inserted | The protection is open until a charge current flows | Plug in the USB with the switch on ON and a programmed ESP32 |
| The computer does not see the serial port | The USB to serial converter runs on the 3.3 V of the board | Put the switch on ON. Use a data cable |
| The charge drops out | The charge asks for up to 0.93 A | Use a charger or a port able to give 2 A |
| The actuator is slow, or the H-bridge cuts out | On USB alone the BUS is at about 4.8 V | Fit the cells, or use a stronger USB supply |
| A sensor gives nothing | Sensors are fed at about 3 V | Use a reed switch or a Hall sensor that works from 2.7 V |
| The charge stays blocked | A cell is reversed, or below the threshold | Check the direction and the voltage of each cell |

## Sources

- Technical manual "Switch Track v1.0", reference MC-ST-MAN-001, revision A, dated 27 December 2026. Every value of this page comes from it.
- Render of the board, the header image of this page: the engravings.
- The manual points to the schematic, the test sheet, the design report and the test firmware of the same repository. They were not read for this page.
- The board is open hardware under the CERN-OHL-S v2 licence, supplied without warranty.

