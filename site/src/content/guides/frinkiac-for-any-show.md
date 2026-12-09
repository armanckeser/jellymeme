---
title: "Frinkiac for any show you own: search your library by quote"
description: "Frinkiac searches The Simpsons by quote. To do the same for any show or film in your own Jellyfin library, search the subtitles and export the frame or a GIF."
h1: "Frinkiac for any show you own"
card: "Search your own shows by quote and get the frame or the GIF"
order: 3
updated: "2026-12-05"
---

[Frinkiac](https://frinkiac.com/) lets you type a Simpsons quote and get the screencap with the line written across the frame. The same team made [Morbotron](https://morbotron.com/) for Futurama and [Master Of All Science](https://masterofallscience.com/) for Rick and Morty. All three cover those shows only, because each site stores a copy of every frame of those shows.

For any other show, the closest thing is to run the same trick on media you already have: search the subtitles for the line, jump to the timestamp, and grab the frame or a few seconds around the line.

## How the trick works

A Frinkiac-style search needs two things for each episode: the subtitle file, which says what was said and when, and the video, to grab frames from. A Jellyfin server already has both. Text subtitles (SRT, ASS, or tracks inside an MKV) come with timestamps, so a search over the subtitle text gives you the exact second to cut.

## The same search with Jellymeme

[Jellymeme](https://github.com/armanckeser/jellymeme) is a self-hosted app that does this for a Jellyfin library:

1. Sign in with your Jellyfin account and index a show. Jellymeme reads the subtitle tracks through Jellyfin, so no media folders need mounting.
2. Type the line, or roughly what happens: "when he admits the robot hand freaks him out". Search goes by meaning, so the words don't have to match.
3. Pick the match, trim the edges, and export a still with the line burned in, the way Frinkiac shows the frame, or a GIF or MP4 of the whole moment.

<figure>
<video src="/gifs/cosmos-laundromat.mp4" poster="/gifs/cosmos-laundromat.jpg" width="480" height="200" autoplay loop muted playsinline aria-label="A captioned Cosmos Laundromat GIF: One doesn't even choose to be a wolf. Or does one?"></video>
<figcaption>Found with the search "goat" and exported as a GIF. <i>Cosmos Laundromat</i> © Blender Foundation, CC BY-SA 3.0 (<a href="https://commons.wikimedia.org/wiki/File:Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm">source</a>).</figcaption>
</figure>

## Where the Frinkiac sites still win

- No setup. Frinkiac runs in a browser; Jellymeme needs a Jellyfin server and a Docker container.
- Shows you don't own. Jellymeme only searches what is in your library, with text subtitles. Image-based PGS and VobSub tracks are skipped.

## Already on Frinkiac's API?

Frinkiac's API is unofficial and undocumented. Jellymeme answers the [Giphy search API](https://github.com/armanckeser/jellymeme#giphy-compatible-api) instead: Giphy bot code works against your own library by changing the base URL and the key.
