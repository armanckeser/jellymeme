import { NextResponse } from 'next/server'
import { handler } from '@/lib/api'
import { getDb } from '@/lib/db'
import { readClipId } from '@/lib/giphy/clip-id'
import { apiKeyProblem, aspectOf, giphyError, giphyGif, meta, momentTitle, publicOrigin } from '@/lib/giphy/gif'
import { requireJellyfinClient } from '@/lib/jellyfin/server'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string }> }

/** GET /v1/gifs/{id}?api_key=, one result again by its id. */
export const GET = handler(async (request: Request, { params }: Ctx) => {
  const denied = apiKeyProblem(request)
  if (denied) return denied

  const { id } = await params
  const ref = readClipId(id)
  if (!ref) return giphyError(404, 'Not found')

  const db = getDb()
  const video = db
    .prepare('SELECT v.season, v.episode, t.name AS titleName FROM video v JOIN title t ON t.id = v.title_id WHERE v.id = ?')
    .get(ref.videoId) as { season: number | null; episode: number | null; titleName: string } | undefined
  if (!video) return giphyError(404, 'Not found')
  // Stored dialogue windows overlap, so the moment's text is the one window that starts nearest to it.
  const line = db
    .prepare('SELECT text FROM line WHERE video_id = ? ORDER BY ABS(start_ms - ?) LIMIT 1')
    .get(ref.videoId, ref.startMs) as { text: string } | undefined

  const title = momentTitle(line?.text ?? '', video.titleName, video.season, video.episode)
  const data = giphyGif({ ...ref, title }, publicOrigin(request), await aspectOf(ref.videoId, requireJellyfinClient()))
  return NextResponse.json({ data, meta: meta() })
})
