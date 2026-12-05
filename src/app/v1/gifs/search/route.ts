import { NextResponse } from 'next/server'
import { handler } from '@/lib/api'
import { readClipId } from '@/lib/giphy/clip-id'
import { apiKeyProblem, aspectOf, giphyError, giphyGif, meta, momentTitle, publicOrigin } from '@/lib/giphy/gif'
import { mediaPath } from '@/lib/giphy/media'
import { requireJellyfinClient } from '@/lib/jellyfin/server'
import { searchScenes } from '@/lib/search/search'

export const runtime = 'nodejs'

/** Rendered as soon as a search returns, so the first GIF a chat bot posts is usually already on disk. */
const PRERENDER = 3

/** GET /v1/gifs/search?q=&limit=&offset=&api_key=, Giphy's search endpoint over your library's dialogue. */
export const GET = handler(async (request: Request) => {
  const denied = apiKeyProblem(request)
  if (denied) return denied

  const params = new URL(request.url).searchParams
  const q = params.get('q')?.trim()
  if (!q) return giphyError(400, 'Missing q')
  const limit = Math.min(Math.max(Number(params.get('limit')) || 25, 1), 50)
  const offset = Math.min(Math.max(Number(params.get('offset')) || 0, 0), 450)

  const client = requireJellyfinClient()
  const { matches } = await searchScenes(null, q, offset + limit)
  const page = matches.slice(offset, offset + limit)
  const origin = publicOrigin(request)

  const data = await Promise.all(
    page.map(async (match) =>
      giphyGif(
        { ...match, title: momentTitle(match.text, match.titleName, match.season, match.episode) },
        origin,
        await aspectOf(match.videoId, client),
      ),
    ),
  )

  for (const gif of data.slice(0, PRERENDER)) {
    const ref = readClipId(gif.id)
    if (ref) void mediaPath(gif.id, ref, 'original', 'gif', client).catch(() => {})
  }

  return NextResponse.json({
    data,
    pagination: { total_count: matches.length, count: data.length, offset },
    meta: meta(),
  })
})
