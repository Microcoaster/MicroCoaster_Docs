---
title: Getting started with the Web App
nav: Getting started
description: What the MicroCoaster Web App is for, how to create an account, and what the dashboard shows.
forum: web-app
status: dev
updated: 2026-12-27
---

:::note In development
The Web App runs and is used by the team with the module prototypes. The modules it controls are not on sale yet.
:::

## What it is for

The Web App is the control desk of a layout. It finds the modules that are connected, shows their state in real time, lets you drive each one by hand, and lets you build sequences that run a whole layout.

It is a website: there is nothing to install. Open [app.microcoaster.com](https://app.microcoaster.dev) in a browser.

## How it reaches your modules

Your modules join your home Wi-Fi and connect to the MicroCoaster server over the internet. Your browser connects to the same server. An order you give in the browser goes to the server, then to the module.

- The server is run by the MicroCoaster team. It is not a third-party cloud service.
- The modules and the device you use do not need to be on the same network.
- Without an internet connection, the modules cannot receive orders from the Web App.

Developers who want purely local control can write their own interface or their own firmware: see [Protocol](/firmware/protocol).

## Create an account

1. Open the Web App and choose **Create one** under the login form.
2. Enter your full name, your email address and a password of at least 6 characters.
3. Select **Create my account**.

In **Profile** you can change your name, your password, the language (English or French) and your notification preferences.

## The dashboard

The dashboard is the first page after login.

| Tile | What it shows |
| --- | --- |
| Total Modules | The modules claimed on your account |
| Online Modules | Those connected and active right now |
| Offline Modules | Those not connected |
| Module Types | How your modules split by type |
| System Status | The state of the link with the server and of the database |

From there, **View Modules** opens your modules and **Add Module** adds one. Next: [Adding and controlling modules](/app/modules).

## Notifications

In your profile, under Notification Preferences, you can ask to be told when one of your modules connects or disconnects, and when a system error occurs.
