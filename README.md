<p align="center"><img src="selfhost/icon.png" alt="Jellymeme logo" width="96" /></p>

<h1 align="center">Jellymeme</h1>

<p align="center"><b>Giphy for your Jellyfin library</b></p>

<p align="center">Describe a moment from anything you own. Get the GIF.</p>

<p align="center">
  <img src="img/film.gif" alt="Typing &quot;what the hell is that&quot; into Jellymeme: a grid of matching GIFs from four Blender films fills in, one is hovered, its link copied, and the GIF plays large" width="640" />
  <br><sub>16 seconds, from search to a GIF link. <a href="https://jellymeme.armanckeser.com/film.mp4">Watch with sound</a>, or <a href="https://jellymeme.armanckeser.com/">try the search in your browser</a>. Four Blender films, <a href="#legal">credits below</a>.</sub>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#things-to-try">Things to try</a> ·
  <a href="#security">Security</a> ·
  <a href="#giphy-compatible-api">API</a> ·
  <a href="#how-it-works">How Jellymeme works</a>
</p>

- **Search by what was said.** Type the line as you remember the words. Jellymeme searches the subtitles of every show and film you've indexed.
- **Trim, caption, export.** A GIF, an MP4 or a still, with the real subtitles or your own words burned in.
- **Montages.** Paste a list of scenes, like the replies to a "best moments" thread, and each line becomes a clip in one cut.
- **Stays on your server.** Jellymeme reads Jellyfin over the Jellyfin API, needs no access to your media folders, and runs on the CPU.

<p align="center">
  <img src="img/flow.gif" alt="Typing a description, choosing the match, trimming to the punchline, turning on subtitles, exporting a GIF" width="800" />
  <br><sub>The whole trip in 30 seconds: type the sentence, the match comes back as a 15-second scene, "Drop the first line" cuts the scene to 8 seconds, and the GIF exports at 720px.</sub>
</p>

If you find Jellymeme useful, please star the repo. Stars help other Jellyfin users find Jellymeme.

## Install

One command, no clone (Compose 2.34+), amd64 or arm64:

```bash
docker compose -f oci://ghcr.io/armanckeser/jellymeme-stack:latest up -d
```

If Compose lists the settings and asks to proceed, press Enter.

Older Compose, or plain Docker:

```bash
docker run -d --name jellymeme --restart unless-stopped \
  -p 8080:8080 -v jellymeme-data:/data \
  -e AUTH_PASSWORD=change-me \
  ghcr.io/armanckeser/jellymeme:latest
```

Then open `http://<server>:8080` and connect Jellyfin in Settings. Jellymeme needs no volume mounts for
your media, only a volume for the Jellymeme database and renders. Leave `AUTH_PASSWORD` out only if nobody
else on your network can reach the server.

**From your server's app store:** add the catalog once, then install Jellymeme like any other app.

| Server | Where | Paste |
| --- | --- | --- |
| Cosmos | Market → Sources → Add Source | `https://armanckeser.github.io/selfhost-apps/servapps.json` |
| Umbrel | App Store → ⋯ → Community App Stores | `https://github.com/armanckeser/selfhost-apps` |
| CasaOS / ZimaOS | App Store → Add Source | `https://github.com/armanckeser/selfhost-apps/archive/refs/heads/casaos.zip` |
| Runtipi | Settings → App Stores → Add App Store | `https://github.com/armanckeser/selfhost-apps` |
| Portainer | Settings → App Templates → URL | `https://armanckeser.github.io/selfhost-apps/portainer/templates.json` |

Unraid's Community Apps doesn't list Jellymeme yet; [selfhost-apps](https://github.com/armanckeser/selfhost-apps#add-the-catalog-to-your-server) has the template to add by hand.

## Security

- **You sign in as a Jellyfin user.** Jellymeme keeps that user's access token, never the password, and
  sees only the libraries that user can open in Jellyfin. The token stays in Jellymeme's database on the
  server and is never sent to the browser; artwork, previews and media all proxy through the server.
  Sign out in Settings, or end the session in Jellyfin → Dashboard → Devices.
- **An API key still works, but is admin-level.** `JELLYFIN_API_KEY` (or `apiKey` on `POST /api/connection`)
  skips the sign-in. Keys from Jellyfin → Dashboard → API Keys can do anything on your server, so prefer
  signing in.
- **One shared password, one user.** `AUTH_PASSWORD` puts a password in front of every page and API
  call. There are no separate accounts.
- **Keep Jellymeme off the open internet.** The app serves plain HTTP. Open the app over your LAN or a VPN, or
  put the app behind a reverse proxy with HTTPS and the password set.

## Things to try

| Type or do this | What you get |
| --- | --- |
| A moment described loosely: "when he refuses to sign and walks out" | The scene, even if nobody says those words, because search goes by meaning |
| A catchphrase the show keeps repeating | Every match in the show; tick several and they become one cut |
| Paste the replies from a "best scenes in this show" thread | One clip per line, matched and in order, as a montage |
| Pick **Still** under Save as | A single frame with the caption burned in, picked from the finished cut |
| Caption → **My own words** | Meme-style text on top instead of the subtitles |
| Edit one subtitle line in a clip | The changed words, still on the frame where the line was spoken |

## Giphy-compatible API

Code written for the Giphy API works against Jellymeme: change the base URL to your server and the key to the one you set in `JELLYMEME_API_KEY`. The API stays off until that variable is set.

```bash
curl "http://<server>:8080/v1/gifs/search?q=robot%20hand&limit=5&api_key=$JELLYMEME_API_KEY"
```

- `GET /v1/gifs/search?q=&limit=&offset=` searches the dialogue of everything you indexed. `limit` is 25 by default and 50 at most.
- `GET /v1/gifs/{id}` returns one result again.
- Each result has `id`, `title`, `url` and `images.original` / `images.fixed_width` with `url` (GIF), `mp4`, `width` and `height`, plus Giphy's `pagination` and `meta`.
- Media links need no key, so Slack and Discord can load them. Each id is signed by your server and names one moment, so a link opens that clip and nothing else.
- A clip renders the first time someone opens a media link (up to 10 seconds, subtitles burned in, 480px or 200px wide) and is served from the cache after that. The top 3 results of every search start rendering straight away.

---

<details>
<summary>How it works</summary>

## How it works

```
Jellyfin  ──subtitles──▶  parse → window → embed  ──▶  SQLite + sqlite-vec
   │                                                          │
   │                          paste ──▶ split ──▶ embed ──▶ KNN search
   │                                                          │
   └──media over HTTP range──▶  ffmpeg: clip → caption → concat → MP4/GIF
```

**Indexing.** For each episode, Jellyfin is asked for its subtitle track as SRT. It transcodes
ASS/SSA and embedded MKV tracks server-side, so Jellymeme never runs ffmpeg to extract subtitles.
Cues are cleaned (speaker labels, sound effects, markup) and grouped into *overlapping dialogue
windows* — a single cue like "No." carries no meaning, and a described scene spans several lines.
Each window is embedded locally with `all-MiniLM-L6-v2` via transformers.js and stored in
`sqlite-vec` alongside the text.

**Matching.** Pasted text is split into descriptions, embedded, and searched with KNN scoped to the
selected title. Because windows overlap, a naive top-k returns five views of the same ten seconds —
so results are de-duplicated by time to yield genuinely distinct moments. That's what makes "try
another match" show you something new.

**Rendering.** ffmpeg reads each clip directly from Jellyfin's static stream endpoint using HTTP
range requests, seeking straight to the timestamp rather than downloading the file. Each segment is
normalised to identical parameters so they can be concatenated with a stream copy, and captions are
burned with libass.

### Why not a Jellyfin plugin?

A plugin lives inside your Jellyfin install and can never be shared with anyone who isn't on your
server. Running as a sidecar keeps that door open, and keeps the ML and video work out of a .NET
plugin sandbox that was never built for it.

### Jellyfin does the parts it's good at

| Job | Who does it | Why |
| --- | --- | --- |
| Library, metadata, episode lists | Jellyfin | It already scanned and organised everything |
| Subtitle extraction and format conversion | Jellyfin | `Stream.srt` converts any text track server-side |
| Preview playback in the browser | Jellyfin transcoder | Chrome won't decode most library MKV/HEVC |
| Frame-accurate clip export | ffmpeg | Jellyfin's stream endpoint has `startTimeTicks` but no end |
| Still frames and GIF palettes | ffmpeg | Not something a media server exposes |
| Semantic search | Jellymeme | Jellyfin only does substring title search |

</details>

## Requirements

- **Jellyfin 10.9+** (developed and verified against 10.11.7) and a Jellyfin account
- A **text-based subtitle track** on the content you want to index — SRT, ASS/SSA, or embedded
  MKV subs. Bitmap subtitles (PGS, VOBSUB) are image-based and are skipped; the UI reports exactly
  which episodes were skipped and why.
- ffmpeg is **not** required system-wide — a static binary ships via `ffmpeg-static`.
- A font must be available for burned captions. Most systems have one; see
  `JELLYMEME_CAPTION_FONT` below.

## Getting started

Open Jellymeme, go to **Settings**, pick your Jellyfin server and sign in with your Jellyfin account, or
with Quick Connect from a device where you're already signed in. Servers on your network are found the way
Jellyfin's own apps find them. In Docker on the default network that broadcast can't reach the LAN, so type
the address, or run the container with `network_mode: host`.

Then:

1. Open **Add shows**, tick the shows and films you want, and click **Add**. Jellymeme reads their
   subtitles and saves after every episode. If the server restarts halfway, open the show and click
   **Look for new episodes** to continue.
2. **Type a line you remember** and choose from the results. Tick several results from one show and
   click **Make cut** to join them, or open a show and pick **Paste a list, one clip per line** to
   turn a list of scenes into a montage.
3. **Edit**: move each clip's start and end, swap in another match or search again for a wrong one,
   caption the whole video or single clips, size and place the text, rewrite subtitle lines, mute clips.
4. Choose MP4, GIF, WebM, or a single frame as PNG or JPG, and click **Make the file**. Over HTTPS you
   can also share the file or copy a still from there. Browsers don't allow either on a plain http address.

<details>
<summary>Trimming, captions and still images</summary>

### Trimming

Each edge of a clip moves both ways. Positive extends the clip outward, negative pulls it inward —
a matched dialogue window is often longer than the moment you actually want, so tightening matters
as much as padding. Drag the slider, nudge with the ± buttons, or use the arrow keys for 250 ms
steps.

### Captions

Three modes: none, the **real subtitles** for that moment (re-fetched from Jellyfin at render time
with their original timings), or your own **custom text** in meme style — uppercase, white with a
heavy outline, top-centre. Captions are burned with libass, so they wrap properly and appear
identically in a still and in the video of the same moment.

Set the mode once for the whole cut; any clip can then be given its own instead.

**Size and placement.** A slider from 50% to 300% of the default type size, and a choice of top,
bottom, or wherever the mode normally puts it. The size is a multiplier rather than a point size, so
captions stay the same relative size whether you export at 320px or 1080px. Set for the cut, and
overridable per clip — a clip can be made larger while still following the cut's words.

**Editing the real subtitles.** With subtitles on, each clip lists the lines that fall inside it and
every one can be rewritten. The timings stay the show's, so a changed word still lands on the frame
where it was spoken — change one name across three clips, drop a line by emptying it, and leave the
rest of the dialogue as recorded. Edits belong to the clip and survive switching caption modes back
and forth. Re-indexing the title can move its cue timings, which is the one thing that will orphan
an edit; the original line comes back if it does.

### Still images

Choose PNG or JPG and a frame picker appears. The frame is grabbed from the finished cut, so any
burned caption is baked in exactly as it appears in the video.

</details>

<details>
<summary>Configuration</summary>

## Configuration

All optional.

| Variable | Default | Purpose |
| --- | --- | --- |
| `JELLYMEME_DATA` | `./data` | SQLite database and cached model weights |
| `JELLYMEME_RENDERS` | `./renders` | Finished exports |
| `JELLYMEME_MODEL_CACHE` | `$JELLYMEME_DATA/models` | Embedding model weights (~90 MB, downloaded once) |
| `JELLYMEME_CAPTION_FONT` | `DejaVu Sans` | Font family for burned captions |
| `JELLYFIN_URL` / `JELLYFIN_API_KEY` | — | Pre-seed the connection instead of using the UI |
| `AUTH_PASSWORD` | — | Ask for this password before any page or API call |
| `DEMO_MODE` | — | `1` locks the library for a public demo: no Settings, Add shows, re-reading or deleting titles. Exports are capped at 3 clips, 30 seconds, 480px and 20 an hour per visitor |
| `JELLYMEME_API_KEY` | — | Turns on the Giphy-compatible API, and is the `api_key` callers send |
| `JELLYMEME_FFMPEG_JOBS` | no limit | How many ffmpeg processes may run at once, across previews, filmstrips and exports |

</details>

<details>
<summary>Performance, running from source, testing and known limitations</summary>

## Performance

On four CPU cores, embedding runs at roughly 600 passages/second. A 22-minute episode produces
~200 dialogue windows, so a 200-episode series indexes in about a minute of embedding plus however
long Jellyfin takes to serve the subtitles. No GPU required.

Rendering is dominated by ffmpeg encode time. A ten-clip montage at 720p takes a few seconds; the
clips are read over HTTP but only the bytes around each timestamp are transferred.

## Run from source

Needs Node.js 20+.

```bash
npm install
npm run dev       # http://localhost:3000
```

`docker compose up -d` from a checkout builds the image from source.

## Testing

```bash
npm test                      # unit tests: parsing, windowing, paste splitting
RUN_FFMPEG_TESTS=1 npm test   # adds the real ffmpeg pipeline and a full end-to-end run
```

The end-to-end suite stands up a mock Jellyfin server implementing endpoint shapes verified against a
real 10.11.7 install, then indexes, searches, builds a montage and renders it — every layer except
Jellyfin itself runs for real. The mock's limits, and which assertions they weaken, are in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Known limitations

- **Dialogue only.** Search matches what characters *say*. A wordless visual gag or a reaction shot
  with no line cannot be found. Visual search would need frame embeddings (CLIP) and a GPU; the
  schema and pipeline are shaped so that could be added alongside rather than replacing this.
- **No transcription.** Content without a text subtitle track is skipped rather than transcribed.
  Adding Whisper for the gaps is the natural next step if your library has holes.
- **Single user.** One optional shared password (`AUTH_PASSWORD`), no accounts. See [Security](#security).
- Seven `npm audit` advisories, all high, all transitive: Next.js and its own tree (`next`,
  `postcss`, `sharp`, `nanoid`) and transformers.js (`onnxruntime-node` → `adm-zip`). They cannot be
  resolved without forcing breaking upgrades, and `onnxruntime-node` is deliberately pinned below
  1.24 for a crash reason described in `docs/ARCHITECTURE.md`.

</details>

## Legal

**Bring your own library.** Jellymeme searches and cuts media you already have on your own
Jellyfin server. It does not download, host, index or distribute anything, and nothing it
reads leaves your machine except requests to your own Jellyfin server.

**What you export is yours to answer for.** A clip or a still is still part of someone
else's film or show. Short excerpts for commentary, criticism or parody may be fair use (US)
or fair dealing (UK, Canada and others), but that depends on the use and the jurisdiction and
is not something this software can decide for you. Share what you have the right to share.
This is not legal advice.

**Not affiliated with Jellyfin.** Jellymeme talks to Jellyfin's public HTTP API. It is not
made, endorsed or supported by the Jellyfin project, and does not use the Jellyfin logo.

**Third-party components**

| Component | Licence | How it arrives |
|---|---|---|
| [FFmpeg](https://ffmpeg.org/legal.html) | LGPL-2.1+ / GPL-2.0+ depending on build | Debian package in the Docker image; `ffmpeg-static` (GPL-3.0-or-later) for local dev |
| [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) | Apache-2.0 | downloaded on first run, not in this repo |
| [transformers.js](https://github.com/huggingface/transformers.js) | Apache-2.0 | npm |
| [sqlite-vec](https://github.com/asg017/sqlite-vec) | MIT / Apache-2.0 | npm |
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3), [Next.js](https://github.com/vercel/next.js), React | MIT | npm |

**Film clips** in this README and on [jellymeme.armanckeser.com](https://jellymeme.armanckeser.com/) are
trimmed and captioned, and each clip keeps its film's license:
*Tears of Steel* © Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/);
*Sprite Fright* © Blender Studio, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/);
*Cosmos Laundromat* © Blender Foundation, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/);
*Elephants Dream* © Blender Foundation / Netherlands Media Art Institute,
[CC BY 2.5](https://creativecommons.org/licenses/by/2.5/).

**Test fixtures.** The two comment threads under `src/lib/montage/*.fixture.txt` keep a real
Reddit thread's layout — usernames, timestamps, vote counts, ads, reply buttons — because the
parser has to survive it, but every name and comment in them is invented.

## Licence

GNU AGPL v3, see [LICENSE](LICENSE).
