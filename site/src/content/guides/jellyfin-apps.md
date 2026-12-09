---
title: "Jellyfin apps: companion apps to run beside your server (2026)"
description: "Self-hosted apps that work with Jellyfin: requests, watch stats, user invites, cleanup, clips and GIFs. What each one does and what each one needs."
h1: "Jellyfin companion apps to run beside your server (2026)"
card: "Requests, stats, invites, cleanup, clips and GIFs"
order: 1
updated: "2026-12-05"
---

Jellyfin plays your media. Companion apps are separate programs, usually one Docker container each, that talk to your server over the Jellyfin API and add a job Jellyfin doesn't do. Looking for a player for your TV or phone instead? The [plugins and apps guide](/guides/jellyfin-plugins/#apps) lists clients by device.

Every app here is free, has public source, and runs on your own hardware.

## Requests and invites

**[Seerr](https://github.com/seerr-team/seerr)** (formerly Jellyseerr). People on your server browse films and shows, ask for one, and you approve the request. Seerr hands approved requests to Sonarr and Radarr. Users sign in with their Jellyfin account, and newer versions take a Quick Connect code too.

**[Wizarr](https://github.com/wizarrrr/wizarr)**. Send someone an invite link; Wizarr creates their Jellyfin account and walks them through installing an app.

## Watch stats and history

**[Jellystat](https://github.com/CyferShepard/Jellystat)** and **[Streamystats](https://github.com/fredrikburmester/streamystats)** keep their own copy of playback history and show who watched what, when, and on which device. Pick one; both answer the same question.

**[Tracearr](https://github.com/connorgallopo/Tracearr)** describes itself as a streaming access manager for Plex, Jellyfin and Emby: who is streaming, from where, on which account.

## Keeping the library tidy

**[Jellysweep](https://github.com/jon4hz/jellysweep)** looks for media nobody has watched in a long time and suggests what to delete.

**[Jellyswarrm](https://github.com/LLukas22/Jellyswarrm)** joins several Jellyfin servers into one library for your users.

## Clips, GIFs and memes

**[Jellymeme](https://github.com/armanckeser/jellymeme)** (made by me). Describe a scene or type a line you half remember; Jellymeme searches your subtitles, then you trim the moment and export a GIF, clip or still with the subtitles or your own caption burned in.

<figure>
<video src="/gifs/sprite-fright.mp4" poster="/gifs/sprite-fright.jpg" width="480" height="200" autoplay loop muted playsinline aria-label="A captioned Sprite Fright GIF: It's like a gnome shagged a mushroom."></video>
<figcaption>Made with Jellymeme from the search "mushroom". <i>Sprite Fright</i> © Blender Studio, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</figcaption>
</figure>

**[Cliparr](https://github.com/TechSquidTV/Cliparr)** clips whatever is playing in Plex or Jellyfin, or a local file, with cropping and subtitle styling in the browser. Use Cliparr when you already know where the moment is, and Jellymeme when you only remember what was said.

**[jelly-clipper](https://github.com/arnolicious/jelly-clipper)** makes clips from Jellyfin and keeps them in each user's profile on your server, for sharing with the other people who use your server.

## Before you add one

- Each app needs a way into Jellyfin. Prefer apps where you sign in as a normal user over apps that ask for an admin API key: a user account sees only what that user can see.
- Keep each app off the open internet unless the app has a sign-in of the app's own. A VPN or an HTTPS reverse proxy covers most setups.
- [awesome-jellyfin](https://github.com/awesome-jellyfin/awesome-jellyfin) lists many more companion apps by category.
