---
title: "How to find a movie or episode by a quote (2026)"
description: "Find which film or episode a line comes from: exact-phrase search, quote sites and clip search engines, and how to search your own Jellyfin library by quote."
h1: "How to find a movie or episode by a quote"
card: "Which film or episode a line comes from, and where in the episode"
order: 4
updated: "2026-12-05"
---

Start with the most exact words you remember. Each step below takes looser input than the last.

## 1. Search the exact phrase

Put the line in double quotes in a web search, for example `"I have nightmares that I'm being chased"`. Quotes force an exact match, so even a short line can find the film. Add the word *quote* or *movie* if the first page is song lyrics. If nothing comes back, take out the words you're least sure of and keep the quotes around the rest.

## 2. Try a quote or clip search engine

- **IMDb** keeps a quotes page for most films and episodes, and a web search for the phrase plus `site:imdb.com` searches those pages.
- **[Yarn](https://getyarn.io/)** searches clips from films and TV by the words spoken, and plays the moment. Good for well-known lines from big releases.
- For The Simpsons, Futurama and Rick and Morty, [Frinkiac](https://frinkiac.com/) and the sister sites by the same team show the exact frame. See [Frinkiac for any show you own](/guides/frinkiac-for-any-show/).

## 3. Describe the scene instead

If you only remember what happens ("the one where they argue about the robot hand"), describe the scene in a search engine or ask in r/tipofmytongue. Mention the year you watched the film, the genre and any actor you recognised.

## 4. Search your own library by quote

When the film or show is in your Jellyfin library, the subtitles already hold every line with a timestamp. [Jellymeme](https://github.com/armanckeser/jellymeme) searches those subtitles across everything you've indexed. You can paraphrase, because search goes by meaning, and Jellymeme shows the episode and the second the line is spoken.

<figure>
<video src="/gifs/tears-of-steel.mp4" poster="/gifs/tears-of-steel.jpg" width="480" height="214" autoplay loop muted playsinline aria-label="A captioned Tears of Steel GIF: I'm freaked out! I have nightmares that I'm being chased..."></video>
<figcaption>The search "when he admits the robot hand freaks him out" found this line. <i>Tears of Steel</i> © Blender Foundation, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</figcaption>
</figure>

From there you can trim the moment and export a GIF, a clip or a still, or just note the episode and timestamp.

Jellymeme needs English text subtitles on the episode (SRT, ASS or embedded MKV tracks). A line that was never spoken, like a sign in the background, won't show up.
