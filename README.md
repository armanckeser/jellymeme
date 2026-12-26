<p align="center"><img src="selfhost/icon.png" alt="" width="80" /></p>

<h1 align="center">Jellymeme</h1>

<p align="center"><b>Giphy for your Jellyfin library.</b><br>Type a line you remember. Get the GIF.</p>

<p align="center">
  <a href="https://jellymeme.armanckeser.com/"><b>Try the search in your browser</b></a> ·
  <a href="#install">Install</a> ·
  <a href="docs/editing.md">Editing</a> ·
  <a href="#giphy-compatible-api">API</a>
</p>

<p align="center">
  <img src="img/hero.webp" alt="Typing &quot;what the hell is that&quot; into Jellymeme. Eight clips from four films fill a grid, one link is copied, and the clip plays large with subtitles." width="760" />
</p>

| You type | You get |
| --- | --- |
| `you broke my heart` | <img src="img/broke-my-heart.webp" alt="A woman glares at a man. Caption: You broke my heart." width="420" /> |
| `this is pretty freaky` | <img src="img/freaky.webp" alt="A man with a robotic eye studies a brain. Caption: This is pretty freaky." width="420" /> |
| `does anyone choose to be a wolf` | <img src="img/wolf.webp" alt="A man in a suit talks to a sheep. Caption: One doesn't even choose to be a wolf." width="420" /> |

- **Half-remembered lines work.** Search goes by the words and by the meaning, across every show and film you add.
- **Real subtitles or your own caption**, burned into a GIF, a video or a still.
- **Paste a list, get a montage.** Copy a "best moments" thread about one show, and Jellymeme finds a clip for up to 60 lines and joins them in one video.
- **Searches stay on your server.** Search runs on the CPU, and Jellymeme only reads from Jellyfin.

## Will Jellymeme work for you?

- **Jellyfin 10.9 or newer.** Tested on 10.11.7 and 12.4. Plex isn't supported.
- **English text subtitles:** SRT, ASS or a text track inside the MKV. Picture subtitles (PGS, VobSub) are skipped.
- **Lines people say.** A silent gag has no words to search for.
- **64-bit Intel, AMD or ARM, no GPU.** The image takes about 800 MB of disk, and Jellymeme about 500 MB of memory at rest. The first run downloads a 90 MB search model. Each search makes 8 short clips, up to four at a time, and Jellyfin converts the video only for HDR and unusual files.

## Install

```bash
docker run -d --name jellymeme --restart unless-stopped \
  -p 8080:8080 -v jellymeme-data:/data \
  -e AUTH_PASSWORD=change-me \
  --add-host host.docker.internal:host-gateway \
  ghcr.io/armanckeser/jellymeme:latest
```

1. Open `http://<your-server>:8080` and type the password you set above.
2. Click **Connect Jellyfin**, type the address of your Jellyfin server and sign in with your Jellyfin account.
3. Pick some shows and films in **Add shows**. A 200-episode series takes a few minutes, plus the time Jellyfin needs to send the subtitles.
4. Type a line.

You mount no media folders, because Jellymeme reads subtitles and video through Jellyfin.

<details>
<summary>Docker Compose, Umbrel, CasaOS, Cosmos, Runtipi, Portainer and Unraid</summary>

<br>

With Docker Compose 2.34 or newer (older versions stop with an error about a `.env` file):

```bash
AUTH_PASSWORD=change-me docker compose -f oci://ghcr.io/armanckeser/jellymeme-stack:latest up -d
```

From an app store, add the catalog once, then install Jellymeme like any other app:

| Server | Where | Paste |
| --- | --- | --- |
| Cosmos | Market → Sources → Add Source | `https://armanckeser.github.io/selfhost-apps/servapps.json` |
| Umbrel | App Store → ⋯ → Community App Stores | `https://github.com/armanckeser/selfhost-apps` |
| CasaOS / ZimaOS | App Store → Add Source | `https://github.com/armanckeser/selfhost-apps/archive/refs/heads/casaos.zip` |
| Runtipi | Settings → App Stores → Add App Store | `https://github.com/armanckeser/selfhost-apps` |
| Portainer | Settings → App Templates → URL | `https://armanckeser.github.io/selfhost-apps/portainer/templates.json` |

Unraid's Community Apps doesn't list Jellymeme yet. [selfhost-apps](https://github.com/armanckeser/selfhost-apps#add-the-catalog-to-your-server) has the template to add by hand.

</details>

**Update:** `docker pull ghcr.io/armanckeser/jellymeme:latest && docker rm -f jellymeme`, then run the install command again. Your shows, montages and sign-in stay in the `jellymeme-data` volume.

**Remove:** `docker rm -f jellymeme && docker volume rm jellymeme-data`. Then delete the Jellymeme device in Jellyfin under Dashboard → Devices, so the saved access stops working.

**With Compose:** to update, run the Compose command again with the same password and `--pull always` at the end. To remove, `docker compose -p jellymeme down && docker volume rm jellymeme_data`.

## Security

- Jellymeme sees only the libraries your Jellyfin user can open. The app keeps that user's access token on your server and never saves the password. To cut access, delete the Jellymeme device in Jellyfin under Dashboard → Devices.
- `AUTH_PASSWORD` puts one shared password in front of every page. There are no separate accounts.
- The app speaks plain HTTP. Use Jellymeme on your home network or a VPN, or put a reverse proxy with HTTPS in front.
- Links to a clip or a finished export work without the password, and each link opens that one file. Discord and Slack can show the GIF only when your server can be reached from the internet. Otherwise, download the GIF and upload the file.

Found a security problem? [Report the problem privately](https://github.com/armanckeser/jellymeme/security/advisories/new).

## Giphy-compatible API

Bots and apps written for Giphy can search your own library. Set `JELLYMEME_API_KEY`, then change the base URL and the key:

```bash
curl "http://<your-server>:8080/v1/gifs/search?q=robot%20hand&limit=5&api_key=$JELLYMEME_API_KEY"
```

[Endpoints and limits](docs/api.md)

## More

- [Trimming, captions, stills and montages](docs/editing.md)
- [Settings](docs/configuration.md)
- [How Jellymeme works](docs/how-it-works.md), and [the architecture](docs/ARCHITECTURE.md) for contributors
- [Report a bug or a wrong match](https://github.com/armanckeser/jellymeme/issues/new/choose)
- [Contributing](CONTRIBUTING.md)

If Jellymeme found your line, please star the repo. Stars help other Jellyfin users find Jellymeme.

## Legal

Jellymeme works on media you already have and downloads no films. A clip is still part of someone else's film or show, so share what you have the right to share. Jellymeme is not affiliated with Jellyfin or GIPHY.

Clips on this page are trimmed and captioned, and each one keeps the film's license: *Tears of Steel* © Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/); *Sprite Fright* © Blender Studio, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); *Cosmos Laundromat* © Blender Foundation, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); *Elephants Dream* © Blender Foundation / Netherlands Media Art Institute, [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/). [Software licenses](docs/licenses.md).

GNU AGPL v3, see [LICENSE](LICENSE).
