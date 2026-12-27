---
title: Timelines
description: Sequences that run several modules one after the other. How to create a timeline, set each step, play it and stop it.
forum: web-app
status: dev
updated: 2026-12-27
---

A timeline is a sequence. It runs your modules in order, each for a set time: the station opens, the launch fires, the smoke starts, a sound plays.

## Create a timeline

1. Open **Timelines**.
2. Select **Create Timeline** and give it a name that says what it does.
3. The timeline opens, empty, with your modules listed next to it.

## Add steps

Drag a module from the list onto the timeline. It becomes a step. Drag more to continue the sequence. The same module can appear several times.

Click a step to configure it.

| Setting | Meaning |
| --- | --- |
| Module name | The module this step drives |
| Execution duration | How long the step runs, in seconds |
| Delay before next | The wait after this step, before the next one starts, in seconds |

## Saving

A timeline saves itself. The indicator shows **Save pending**, then **Saving**, then **Saved**. If it shows **Save error**, check your connection before you leave the page.

## Play and stop

**Play Timeline** runs the sequence from the first step. **Stop Timeline** interrupts it.

A timeline with no step cannot be played.

**Clear** empties the timeline. The Web App asks for confirmation first.

## An example

The idea behind timelines, as the team described it:

| Time | Step |
| --- | --- |
| T0 | Start the station |
| T + 15 s | Launch |

:::todo Behaviour of a timeline
Three points are not documented: what a timeline does when one of its modules is offline, whether several timelines can run at once, and whether a timeline can loop.
:::
