# Giphy-compatible API

Code that uses Giphy's search works with Jellymeme: change the base URL to your server, and the key to the value of `JELLYMEME_API_KEY`. Trending, random and translate aren't there. The API is off until that variable is set.

```bash
curl "http://<your-server>:8080/v1/gifs/search?q=robot%20hand&limit=5&api_key=$JELLYMEME_API_KEY"
```

| Request | What comes back |
| --- | --- |
| `GET /v1/gifs/search?q=&limit=&offset=` | Matches from everything you added. `limit` is 25 by default, 50 at most. |
| `GET /v1/gifs/{id}` | One result again |

Each result has `id`, `title`, `url`, and `images.original` and `images.fixed_width`, both with `url` (GIF), `mp4`, `width` and `height`. Giphy's `pagination` and `meta` are there too, but `total_count` counts only the matches found so far.

**Media links need no key.** Your server signs each id, and a link opens that one clip. Slack and Discord can load the GIF only when your server can be reached from the internet.

**The first load is slower.** A clip is made the first time somebody opens the link: up to 10 seconds of film, subtitles burned in, 480 or 200 pixels wide. After that the file comes from a cache. The top 3 results of a search start rendering straight away.
