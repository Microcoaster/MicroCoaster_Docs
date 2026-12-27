---
title: Timelines
description: A time-based editor that places audio and switch actions on eight tracks. How to create a timeline, set each action, play it and pause it.
forum: web-app
status: dev
updated: 2026-12-27
---

A timeline is a time-based sequence. The actions of your modules are placed at a start time on one of eight tracks. In version 0.1.0 two module types have timeline actions: the audio player, to play a file, and the Switch Track, to switch left or right.

## Create a timeline

1. Open **Timelines**.
2. Select **Create Timeline** and give it a name that says what it does.
3. The timeline opens, empty, with your modules listed next to it.

## Add actions

Drag a module from the list onto a track, at the time where its action must start. Actions on different tracks can overlap. The same module can appear several times as long as its actions do not overlap in time. A drop is also refused when all the tracks are busy at that position.

Click an action to configure it.

| Setting | Meaning |
| --- | --- |
| Action | Play audio for an audio player. Switch left or switch right for a Switch Track |
| Start time | When the action starts, in seconds |
| Duration | Audio only, from 1 to 300 s. A switch action has a fixed duration of 3 s |
| Audio file, volume, start offset | Audio only: the file to play, its volume in percent, and the second of the file where playback starts |

The same dialog has a button that deletes the action.

## Saving

A timeline saves itself. The indicator shows **Save pending**, then **Saving**, then **Saved**. If it shows **Save error**, check your connection before you leave the page.

## Play and pause

Two buttons with no text control playback. The first plays the timeline from the start. The second pauses it, then resumes it. There is no stop button.

A timeline with no action cannot be played. Playback does not start either when the link between the page and the server is lost.

Playback is run by the open browser page. An action on a module that is offline is skipped with a warning, and the rest of the timeline keeps playing.

Version 0.1.0 has no button that empties a timeline. Actions are deleted one by one.

## Sources

- `MicroCoasterWebApp` repository, version 0.1.0: `views/timelines.ejs` and `public/js/timelines.js` for the tracks, the actions, their settings and playback.
