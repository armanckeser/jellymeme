# How Jellymeme works

```
Jellyfin  ──subtitles──▶  split into short exchanges ──▶  SQLite
   │                                                        │
   │                              your line  ──────────▶  search
   │                                                        │
   └──────video──────▶  ffmpeg: cut, caption, join  ──▶  GIF, MP4, still
```

**Reading the subtitles.** Jellyfin hands over each episode's subtitle track as text, whatever format the file has. Jellymeme strips speaker names, sound effects and markup, then groups the lines into short overlapping exchanges, because "No." alone says nothing about a scene.

**Searching.** Every search runs two ways: by the words, and by meaning. Meaning comes from a small language model (`all-MiniLM-L6-v2`, English only) that runs on the CPU inside the container. Matches from the same few seconds are merged, so each result is a different moment.

**Cutting.** ffmpeg reads the clip from Jellyfin, starting at the right second, so an export doesn't download the whole film. Subtitles are drawn on the video the same way for a GIF, a video and a still.

**Speed.** Reading a 200-episode series takes a few minutes on a laptop, plus the time Jellyfin needs to send the subtitles.

## Why not a Jellyfin plugin?

A plugin runs inside the Jellyfin server, so a crash in the search model or in ffmpeg could stop your films too. A separate container can stop, update or fail without touching Jellyfin. Jellyfin still does some of the work: the video for every clip is converted there.

## What Jellymeme can't do

- Find a scene where nobody speaks.
- Read picture subtitles (PGS, VobSub) or make subtitles from the audio.
- Search in languages other than English.
- Keep separate accounts. One password covers everybody.

Working on the code? Read [the architecture notes](ARCHITECTURE.md).
