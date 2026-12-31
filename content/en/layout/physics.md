---
title: Coaster physics
nav: Physics
description: The physics of a MicroCoaster layout. Forces, energy, friction, g-forces, the elements, worked figures and the train.
forum: circuits
updated: 2027-01-01
---

This page explains the physics of a MicroCoaster layout: forces, energy, friction, g-forces, the elements, the calculations and the train.

The practical side is in [Designing a layout](/layout/design). The parts and supports of the loop are in [Building a looping](/layout/looping). The train has its page: [The Legacy train](/legacy/train). The technical words are in the [glossary](/start/glossary).

The formulas use four letters. v is the speed of the train in metres per second. h is a height in metres. r is the radius of a curve in metres. g is the acceleration of gravity, 9.81 m/s². The mass of the train appears in none of them: see [6.1 Calculating Forces](/layout/physics#6-1-calculating-forces).

## Forces

- **1.1 Gravity.** Gravity pulls the train down, towards the centre of the Earth, with a force equal to its weight. It never stops and never changes. It is the only engine of the layout once the train has left the lift.
- **1.2 Inertia.** An object keeps its motion as long as no force changes it. A moving train goes on in a straight line, at constant speed. To make it turn, climb or dive, the track has to push on it.
- **1.3 Centripetal force.** To follow a curve of radius r at speed v, the train needs a net force towards the centre of the curve equal to its mass times v²/r. This is the centripetal force. It is not one more force added to the others. It is the name of what gravity and the push of the rails must add up to, towards the centre.

Three consequences follow from 1.3.

- The force needed grows with the square of the speed. Twice as fast in the same curve takes four times the force.
- The force needed grows as the curve tightens. Half the radius takes twice the force.
- A force that stays perpendicular to the motion turns the train without changing its speed. Only gravity along a slope and friction change the speed.

On a MicroCoaster layout, the rails supply this force through the wheels, and the supports hold the rails. A fast and tight curve is therefore the place where the track is loaded most: see [Supports](/layout/design#supports).

## Energy

- **2.1 Potential energy.** It comes from height. It equals mass × g × h. The lift gives it to the train: the higher the top of the lift, the more energy there is for the lap.
- **2.2 Kinetic energy.** It comes from motion. It equals half the mass times v². Because of the square, twice the speed is four times the energy.
- **2.3 Conservation of energy.** Energy is neither created nor destroyed. As the train descends, potential energy turns into kinetic energy. As it climbs, the reverse happens.

Without any loss, the sum of the two energies would stay the same along the whole lap. At any point, the kinetic energy gained would equal the potential energy lost since the top. This gives the speed after a descent of height h, starting from rest:

v = √(2·g·h)

In reality, friction turns part of the energy into heat at every metre. The balance becomes: energy at the top = potential energy + kinetic energy + losses so far. If a fraction p of the starting energy has been lost on the way down, the speed is:

v = √(2·g·h·(1 − p))

Released on a slope, the train therefore climbs a little less high on the other side at each pass.

::assembly energy-swing | The height h turns into speed v, then back again. A line marks each height reached, here with 20 % of the energy lost at each crossing. Time is slowed down

Two rules for the designer come from this. No point of the layout can be higher than the top of the lift, and every high point must be lower than the one before it. A train that just comes back to the foot of the lift has spent in losses exactly the height the lift gave it.

How much lift a layout needs is in [The lift comes first](/layout/design#the-lift-comes-first) and in [Lift V1](/drive/lift-hill).

## Friction

Friction is the force that opposes the motion between two surfaces in contact. On a coaster it acts between the wheels and the rails, and inside the wheels, on their axles. It always takes speed away. It never gives any.

### 3.1 Friction and Acceleration

On a slope, gravity accelerates the train and friction holds it back. The train gains speed when the slope is steep enough for gravity to win, and loses speed on the flat and uphill.

A wheel that does not touch the rail does not turn. When it comes into contact, the rail has to spin it up to the speed of the train. This takes a little energy each time: it is a small loss.

A wheel pressed harder on the rail rubs harder. Friction therefore grows where the g-forces are high: in the valleys, in tight curves and at the bottom of a loop. See [G-forces](/layout/physics#g-forces).

### 3.2 Minimizing Friction

On a model, the energy goes to four places.

- **The wheels and their axles.** Dust slows them down. Use no lubricant at all, because it holds the dust, and clean regularly with air. See [Care](/legacy/train#care).
- **A track that moves.** A rail that bends under the train takes energy and does not give it back. The rule of thumb is one support every 15 cm. The more supports, the better: see [Supports](/layout/design#supports).
- **Side loads.** In a curve that is not banked enough, the train leans on its side wheels. Banking puts the load back on the running wheels: see [5.5 Banked Turns](/layout/physics#5-5-banked-turns).
- **Kinks.** An abrupt change of direction or of banking is a very tight curve over a very short length. The load peaks there, and so does the friction. Smooth transitions cost less: see [Shaping the track](/layout/design#shaping-the-track).

The air also slows the train, but at the speeds of a model it is a small share of the losses.

Losses add up with the length of track. On a Legacy Kit, about 30 cm of descent feed about 3.5 m of free track. The lap closes only if the track takes, on average, less than 9 cm of height per metre.

To measure the losses of a section, let the train go from a known height h1 and note the height h2 it reaches on the next climb. The fraction lost is 1 − h2/h1. To find where a section rubs, push the train slowly by hand, as described in [While you test](/legacy/tips#while-you-test).

Friction is also what stops the train at the end of the lap: see [Brake run](/drive/brake-run).

## G-forces

- **4.1 What are G-forces?** What a rider feels as weight is not gravity itself. It is the push of the seat. A g-force compares this push with the rider's weight. Sitting still, the seat pushes with exactly the weight: 1 g. In free fall, nothing pushes: 0 g. One g is also the name of the acceleration of gravity, about 9.8 m/s².
- **4.2 Positive and Negative G-forces.** More than 1 g makes the rider feel heavier and presses them into the seat. Less than 1 g makes them feel lighter. At 0 g the rider floats: this is airtime. Below 0 g the rider is lifted from the seat and held by the restraint: these are negative g.

Where each one happens depends on the curve of the track and on the speed, not on going up or down.

- **Heavier where the track curves upward.** This is the bottom of a drop, a valley, the bottom of a loop, at the moment the track rises again. The track has to carry the train and also turn it upward. The force felt is 1 + v²/(r·g).
- **Lighter where the track curves downward.** This is the top of a hill. Gravity does part of the turning, or all of it. The force felt is 1 − v²/(r·g). It reaches 0 g when v = √(g·r), and goes negative above that speed.
- **Sideways in a flat curve.** The force felt to the side is v²/(r·g).

A model carries no rider, but the same numbers apply to the train. At 3 g the track carries three times the weight of the train, the wheels rub three times harder and the rails bend three times more. Below 0 g the train hangs from the wheels that run under the rails.

## Elements

### The heartline

The heartline is an imaginary line that follows the average position of the rider's heart along the ride, at about the chest height of a seated rider. On the drawing below it is the line of red dots.

![The heartline in red dots, drawn above a banked track standing on its supports and platforms](manual:guide/08)

The line does not follow the rails. It runs above the track, on the side where the rider sits. When a track banks or rolls by turning around its rails, everything above the rails swings sideways. When it turns around the heartline, the rails move around the rider and the rider goes straight on. The side forces are lower. The heartline therefore shapes drops, turns and inversions. A heartlined roll is one such inversion.

On a model the same rule holds for the train. Its mass sits above the rails. A roll drawn around a line a little above the track shakes the train less than a roll drawn around the spine.

::assembly roll-axis | The same roll, taken at the same speed. At the back, the track turns around the spine: the line, which follows the riders' hearts, makes a corkscrew. At the front, it turns around the heartline: the line stays straight. Time is slowed down

### 5.1 Drops and Hills

**A drop** turns height into speed. Without losses the speed at the bottom is v = √(2·g·h). It depends on the height lost, not on the slope and not on the mass of the train. A steeper drop reaches the same speed over less track, so it loses less on the way.

**The valley** at the bottom is where the train is fastest and heaviest: 1 + v²/(r·g). A wide valley keeps the load low. A tight one loads the rails and costs speed. Put supports under it.

**A hill** turns speed back into height. The train can climb no higher than the point it came from, minus the losses. At the crest the force felt is 1 − v²/(r·g). A crest of 10 cm radius gives 0 g at about 1 m/s. Faster than that, the train pulls up on the rails.

A crest reached with almost no speed is where a train stops and rolls back. Keep a margin, because the losses change from day to day: see [Speed](/layout/design#speed).

### 5.2 Loops

A loop is a full vertical turn, with the train upside down at the top. It is shaped like a teardrop rather than a circle: see [The shape](/layout/looping#the-shape).

At the top, gravity points to the centre of the curve. It can do all the turning alone if the train goes at v = √(g·r), where r is the radius at the top. This is the minimum speed. Faster, the train presses on the rails. Slower, it hangs from the wheels under the rails. This is a stall, which asks more of the supports: see [Supports](/layout/design#supports).

This explains the teardrop. A small radius at the top asks for little speed there. A large radius at the bottom keeps the load low where the train is fastest. A round loop of the same height does worse on both counts: the figures are in [6.1 Calculating Forces](/layout/physics#6-1-calculating-forces).

::assembly loop-shapes | A round loop, then a teardrop of the same height, taken in one run without losses. The longer the line, the greater the force felt. Time is slowed down

The loop of the page [Building a looping](/layout/looping) is about 31 cm high from the lowest point of the track to the top. Its radius is about 6 cm at the top and about 30 cm in the valleys on each side.

### 5.3 Corkscrews

A corkscrew turns the train upside down while it keeps moving forward. The track winds like a spring laid on its side.

A corkscrew climbs only by its own diameter, so it costs little height. A train that enters at 2.0 m/s a corkscrew 8 cm in diameter still has about 1.6 m/s at the top, before losses. The same train would not reach the top of the 31 cm loop.

What a corkscrew costs is the twist. The tighter it is, the faster the train has to roll over, and the harder the wheels are pushed sideways. Each coach is also turned against the next one. Three rules follow.

- Stretch it. A longer corkscrew rolls the train more slowly for the same result.
- Twist evenly from one end to the other, around the heartline rather than around the spine.
- Trim the rails. In a roll one rail is shorter than the other: see [Rails](/legacy/tips#rails).

A train that stops in a corkscrew points to a twist that is too tight: see [Speed](/layout/design#speed).

### 5.4 Helixes

A helix is a curve that keeps turning for a full circle or more, flat or while descending or climbing.

It behaves like a banked turn that lasts. The side force v²/(r·g) is there the whole way round, and the track is long: one turn of 15 cm radius is 94 cm of track. A helix therefore takes more speed than its size suggests.

- **A descending helix** pays for its losses with its own height. The speed stays about constant when each turn drops by what it loses.
- **A flat helix** only slows the train. The banking that is right at the entrance is too much at the exit. Lower the banking along the helix, or tighten the radius as the train slows down.
- **A climbing helix** loses speed twice, to height and to friction. Keep it short.

Place a helix where the train has speed to spare. When the train does not come back to the lift, raise the hill before the last helix rather than the helix itself: see [Speed](/layout/design#speed).

### 5.5 Banked Turns

In a flat curve the rails must push the train sideways, towards the centre. The train leans on its side wheels, and the force tries to tip it outward. The side force, in g, is v²/(r·g).

Banking tilts the track so that the push of the rails does this work. At the right angle there is no side force left. The whole load goes through the running wheels:

tan(angle) = v²/(r·g)

The force felt is then 1/cos(angle), and it presses the train straight onto the track.

::assembly bank-turn | The same curve at the same speed, flat, then banked. In caramel, the force that pushes the train sideways. In black, the one that presses it onto the track. Time is slowed down

- The right angle depends on the speed. A fast curve needs more banking than a slow one of the same radius.
- A tighter curve needs more banking at the same speed.
- Banking that is right for one speed is too much for a slower train, which then leans on its inner side wheels.

The banking has to come in gradually, together with the curve. A curve that starts before its banking loads the side wheels at the entrance. The gesture is in [Shaping the track](/layout/design#shaping-the-track).

## Designing

### 6.1 Calculating Forces

Three assumptions keep the calculation simple.

- g = 9.81 m/s².
- The train is treated as a single point. Its mass cancels out of every formula: a heavier train is not faster.
- The losses are given as a percentage of the starting energy. The 20 % used below is an example. Measure your own with the method of [3.2 Minimizing Friction](/layout/physics#3-2-minimizing-friction).

The formulas are those of the sections above.

- Speed after a descent of height h: v = √(2·g·h), or v = √(2·g·h·(1 − p)) with a fraction p lost.
- Force felt at the bottom of a valley: 1 + v²/(r·g). At the top of a hill: 1 − v²/(r·g).
- Minimum speed at the top of a loop: v = √(g·r).
- Starting height for a loop of height H and top radius r: H + r/2 without losses, (H + r/2)/(1 − p) with losses.
- Side force in a flat curve: v²/(r·g). Banking that cancels it: tan(angle) = v²/(r·g).

The heights of the example come from the kits. The layout of the Legacy Kit is 35 cm high and the one of the Starter Kit is 24 cm high, so the drops are taken at 30 cm and 20 cm. The loop is the one of [Building a looping](/layout/looping), with the dimensions given in [5.2 Loops](/layout/physics#5-2-loops).

| Question | Data | Result |
|---|---|---|
| Speed at the bottom of a drop | h = 0.30 m, no losses | √(2 × 9.81 × 0.30) = 2.43 m/s |
| The same drop with losses | 20 % lost | 2.17 m/s |
| Speed at the bottom of a smaller drop | h = 0.20 m | 1.98 m/s without losses, 1.77 m/s with 20 % lost |
| Minimum speed at the top of the loop | r = 0.06 m | √(9.81 × 0.06) = 0.77 m/s |
| Starting height for the loop | H = 0.31 m, r = 0.06 m | 0.31 + 0.03 = 0.34 m without losses, 0.43 m with 20 % lost |
| Force at the bottom of the loop | start at 0.34 m, valley of r = 0.30 m | 2.58 m/s, then 1 + 2.58²/(0.30 × 9.81) = 3.3 g |
| Force at the top of the loop | at the minimum speed | 0 g |
| Force at the top of the loop | start at 0.40 m, no losses | 1.33 m/s at the top, 2 g towards the rails |
| A round loop of the same height | r = 0.155 m | 1.23 m/s at the top, start at 0.39 m, 6 g at the bottom |
| Side force in a flat curve | v = 1.5 m/s, r = 0.15 m | 1.5 g |
| Banking that cancels it | the same curve | 57 degrees, and the train feels 1.8 g |
| A slower and wider curve | v = 1.0 m/s, r = 0.20 m | 0.5 g to the side, cancelled at 27 degrees |

Four things can be read in these figures.

- **Losses cost less speed than energy.** With 20 % of the energy lost, the speed falls by 11 %, because the speed follows the square root of the energy.
- **This loop needs height.** The train has to start at least 34 cm above the bottom of the loop, and 43 cm with 20 % lost. This is more than a Legacy Kit layout, which is 35 cm high in all. Under the lift of the kit, draw the loop smaller.
- **Size does not change the g-forces.** Halve every dimension of an element and the starting height: the speeds fall, the g-forces stay the same. A shape copied from a real coaster gives the same g on the model. Friction does not follow this rule. It weighs more on a small train.
- **The teardrop is worth it.** The round loop asks for 5 cm more starting height and nearly doubles the load at the bottom.

### The art of shaping

A layout is driven first by engineering, but what is seen counts too. Six points matter for the look of the track.

- **Sweeping curves.** Long curves that lead from one element to the next, with no abrupt change of direction.
- **Smooth transitions.** Gradual passages between drops, turns and inversions. They are also what costs the least speed: see [3.2 Minimizing Friction](/layout/physics#3-2-minimizing-friction).
- **Dynamic elevation changes.** Rises, drops and hills of different heights, for a varied profile.
- **Balance and symmetry.** Symmetrical elements give harmony. Small variations keep the layout from being monotonous.
- **Visual focal points.** A large drop or an inversion placed where it draws the eye.
- **Integration with surroundings.** A track that fits its setting or the theme of the coaster.

![A hill of track coming down on three supports and a line of platforms](manual:guide/11)

The physics sets the order of the elements. The tall ones and the fast ones come first, while the train has its energy. The low and slow ones come last. The gestures for forming the track are in [Shaping the track](/layout/design#shaping-the-track).

::assembly element-order | The same three hills. At the back, from the tallest to the lowest: the train gets through. At the front, in the opposite order: it stalls. The line marks the height the train can still reach, here with 6% of the distance travelled lost in height. Time is slowed down

## Dynamics

### 7.1 Train Design and Weight Distribution

The train has three coaches behind a front chassis. It is 120 mm long and rides on 24 stainless steel wheels.

**Mass.** The mass of the train cancels out of every formula of 6.1. A heavier train is not faster. The friction at the wheels grows with the weight, and so does the bending of the track. Adding a coach is not the way to get through an element: see [Speed](/layout/design#speed).

**Wheels.** The train rides on four wheel assemblies of six wheels each. Two wheels run on top of the rails, two against their sides and two under them. They hold the train on the track in every position, upside down included. Each kind takes its load in turn: the top wheels in a valley, the side wheels in a flat curve, the wheels under the rails over a fast crest. Their assembly and care are in [The Legacy train](/legacy/train).

**Length.** The train is not a point. Over a crest, the front coaches are already going down while the rear ones still climb. Its centre of mass never rises quite as high as the track, nor sinks as low. At the top of the 31 cm loop, the train covers about 115 degrees of the curve and its centre passes about 1 cm below the top of the track. The figures of 6.1 are therefore slightly on the safe side. The other side of the coin is the tight curve: the shorter the radius against the length of a coach, the more the coaches angle against each other and the harder the side wheels work.

::assembly curve-angle | The angle between two neighbouring coaches, seen from above: closed on a straight, about 10 degrees in a curve of 28 cm radius, about 22 degrees in a curve of 12.5 cm. Time is slowed down

**Weight distribution.** The load on a curve is shared between the four wheel assemblies. It is shared evenly when each coach weighs the same and when the weight sits between the two rails. If you load the train, with figures for example, put the same weight in each coach and the same on both sides. Weight placed high moves the centre of mass away from the rails. The train then leans harder on its side wheels in every curve that is not banked exactly.

**The front chassis.** It leads the train into each curve and carries the two ball bearings. When the train loses speed, check that this chassis rolls freely: see [The train loses speed over time](/legacy/train#the-train-loses-speed-over-time).

Going further: [The manuals and the guide](/start/manuals) gives the reading order, the [Glossary](/start/glossary) defines the words and the [General index](/start/index) leads to each subject.
