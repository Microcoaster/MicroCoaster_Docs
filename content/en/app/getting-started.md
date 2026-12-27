---
title: Getting started with the Web App
nav: Getting started
description: What the MicroCoaster Web App is for, how to create an account, and what the dashboard shows.
forum: web-app
status: dev
updated: 2026-12-27
---

:::note In development
The Web App is at version 0.1.0. The modules it controls are not on sale yet.
:::

## What it is for

The Web App is the control desk of a layout. It lists the modules you have added to your account, shows their state in real time, lets you drive each one by hand, and lets you build timed sequences of audio and switch actions.

It is a website: there is nothing to install. Open [app.microcoaster.com](https://app.microcoaster.com) in a browser.

## How it reaches your modules

Your modules join your home Wi-Fi and connect to the MicroCoaster server over the internet. Your browser connects to the same server. An order you give in the browser goes to the server, then to the module.

- The modules and the device you use do not need to be on the same network.
- Without an internet connection, the modules cannot receive orders from the Web App.

Developers who want purely local control can write their own interface or their own firmware: see [Protocol](/firmware/protocol).

## Create an account

1. Open the Web App and choose **Create one** under the login form.
2. Enter your full name, your email address and a password of at least 6 characters, then the password a second time.
3. Select **Create my account**.

In **Profile** you can change your name, your email address, your password, the language (English or French) and your notification preferences.

## The dashboard

The dashboard is the first page after login.

| Tile | What it shows |
| --- | --- |
| Total Modules | The modules claimed on your account |
| Online Modules | Those connected and active right now |
| Offline Modules | Those not connected |
| Module Types | How your modules split by type |
| System Status | Two lines: WebSocket connected and Database connected |

From there, **View Modules** opens your modules and **Add Module** adds one. Next: [Adding and controlling modules](/app/modules).

## Notifications

In your profile, under Notification Preferences, you can ask to be told when one of your modules connects or disconnects, and when a system error occurs.

## Sources

- `MicroCoasterWebApp` repository, version 0.1.0: README for the address, `views/register.ejs`, `views/profile.ejs` and `views/dashboard.ejs` for the forms and the tiles, `routes/modules.js` for the way a module is added.
