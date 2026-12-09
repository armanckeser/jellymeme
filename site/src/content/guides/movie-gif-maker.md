---
title: "Make a GIF from a movie you own: three ways (2026)"
description: "Turn a scene from a film or episode you own into a GIF with subtitles: an online GIF maker, one ffmpeg command, or a self-hosted app for Jellyfin."
h1: "Make a GIF from a movie you own"
card: "Online maker, one ffmpeg command, or straight from Jellyfin"
order: 5
updated: "2026-12-05"
---

Pick the way that fits how often you do this. All three need the video file or a server that has the file; none of them download films for you.

## 1. An online GIF maker

Sites like [Giphy's GIF maker](https://giphy.com/create/gifmaker) and [Ezgif](https://ezgif.com/video-to-gif) take an uploaded video clip, let you set start and end, and add text. Easiest for a one-off. The catch: you first cut a short clip yourself, the upload size is limited, and the clip goes to someone else's server.

## 2. One ffmpeg command

[ffmpeg](https://ffmpeg.org/) makes a better-looking GIF than most web tools because the command builds a colour palette for the clip first. This cuts 4 seconds starting at 1:23, at 480 pixels wide and 12 frames a second:

```bash
ffmpeg -ss 00:01:23 -t 4 -i movie.mkv \
  -vf "fps=12,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" \
  clip.gif
```

To burn in the film's own subtitles, add `subtitles=movie.mkv,` at the start of the `-vf` filter. With `-ss` before `-i`, ffmpeg seeks fast but the subtitle timing shifts, so move `-ss` after `-i` when subtitles are on. Finding the timestamp is the slow part.

## 3. Straight from your Jellyfin library

If your films and shows are in Jellyfin, [Jellymeme](https://github.com/armanckeser/jellymeme) skips the timestamp hunt. Type the line or describe the moment, pick the match, trim the edges, and export. Jellymeme reads the video through Jellyfin and burns in the real subtitles or your own caption.

<figure>
<video src="/gifs/sprite-fright.mp4" poster="/gifs/sprite-fright.jpg" width="480" height="200" autoplay loop muted playsinline aria-label="A captioned Sprite Fright GIF: It's like a gnome shagged a mushroom."></video>
<figcaption>Searched "mushroom", exported as a 480-pixel GIF. <i>Sprite Fright</i> © Blender Studio, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</figcaption>
</figure>

## Tips for a GIF people will watch

- Keep the clip to the line plus a short pause after the line; 2 to 5 seconds loops well.
- 480 pixels wide and 12 to 15 frames a second keeps most GIFs under a few megabytes.
- Chat apps often play MP4 better than GIF. Jellymeme exports both.
- A GIF of a film is still part of someone else's work. Short excerpts for commentary or parody may be fair use, depending on where you live.
