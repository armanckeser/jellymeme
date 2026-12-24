# Settings

Every variable is optional, and the defaults are for the Docker image. Pass variables with `-e` to `docker run`, or under `environment:` in a Compose file.

| Variable | Default | What the variable does |
| --- | --- | --- |
| `AUTH_PASSWORD` | none | Asks for this password before any page |
| `JELLYMEME_API_KEY` | none | Turns on the [Giphy-compatible API](api.md), and is the key callers send |
| `JELLYFIN_URL`, `JELLYFIN_API_KEY` | none | Connects with an API key, so nobody signs in. A Jellyfin API key can do anything on your server, so signing in is safer. A sign-in saved in Settings is used instead of these two. |
| `JELLYMEME_CAPTION_FONT` | `DejaVu Sans` | Font for burned-in captions. The font must be installed in the container. |
| `JELLYMEME_FFMPEG_JOBS` | no limit | How many ffmpeg processes may run at once |
| `JELLYMEME_CACHE_MAX_BYTES` | `2147483648` (2 GB) | Disk for previews and clips, in bytes. Exports don't count. |
| `JELLYMEME_DATA` | `/data` | Database and search model |
| `JELLYMEME_RENDERS` | `/data/renders` | Exports, previews and clips. Exports stay until you delete the files. |
| `JELLYMEME_MODEL_CACHE` | `/data/models` | The search model, about 90 MB, downloaded once |
| `DEMO_MODE` | off | `1` locks the library for a public demo and caps exports at 3 clips, 30 seconds, 480 pixels and 20 an hour per visitor |

## Jellyfin isn't in the list of servers

Jellymeme finds servers the way Jellyfin's own apps do, with a broadcast on your network. A container on Docker's default network can't send that broadcast, so type the address, or run the container with `--network host`.

If Jellyfin runs on the same machine as Jellymeme, `localhost` means the Jellymeme container. Use the machine's network address instead, for example `http://<your-server>:8096`.
