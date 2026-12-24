# Contributing

Found a bug, a wrong match or a missing feature? [Open an issue](https://github.com/armanckeser/jellymeme/issues/new/choose). You don't need to know the code.

## Wrong matches help most

When a line you typed finds the wrong scene, send the line, the show and what came back. Search quality is tested on lines like that. Subtitles are enough; never attach a clip from a film.

## Pull requests

Open an issue first for anything bigger than a small fix, so nobody writes code that can't go in.

Each release replaces the `main` branch here with a copy of the working repository. Accepted pull requests are copied over by hand and then closed instead of merged. The release notes name you.

## Run from source

Needs Node.js 22 or newer and a Jellyfin server.

```bash
npm install
npm run dev                   # http://localhost:3000
npm test                      # unit tests
RUN_FFMPEG_TESTS=1 npm test   # also renders real clips
npm run typecheck && npm run lint
```

`docker compose up -d` builds the image from your checkout.

Read [the architecture notes](docs/ARCHITECTURE.md) before you change search, trimming or rendering. The notes list what breaks easily.
