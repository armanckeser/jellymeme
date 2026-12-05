// The Giphy API's response shape, trimmed to the fields Giphy clients read, so code written against
// api.giphy.com works against Jellymeme by swapping the base URL and the key.
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import type { JellyfinClient } from '@/lib/jellyfin/client'
import { clipId, type ClipRef } from './clip-id'
import { SIZES, type MediaSize } from './media'

/** The ?api_key= a caller must send; the API is off until JELLYMEME_API_KEY is set. */
export function apiKeyProblem(request: Request): Response | null {
  const expected = process.env.JELLYMEME_API_KEY
  if (!expected) return giphyError(404, 'The API is off. Set JELLYMEME_API_KEY to turn it on.')
  const given = new URL(request.url).searchParams.get('api_key')
  return given === expected ? null : giphyError(401, 'Unauthorized')
}

export function giphyError(status: number, msg: string): Response {
  return NextResponse.json({ data: [], meta: meta(status, msg) }, { status })
}

export const meta = (status = 200, msg = 'OK') => ({ status, msg, response_id: randomUUID() })

/** The public origin media URLs are built on, as the caller reached this server. */
export function publicOrigin(request: Request): string {
  const url = new URL(request.url)
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '')
  return `${proto.split(',')[0]}://${host.split(',')[0]}`
}

const aspects = new Map<string, number>()

/** Height over width for a video, asked of Jellyfin once per video; 9/16 when Jellyfin doesn't say. */
export async function aspectOf(videoId: string, client: JellyfinClient): Promise<number> {
  const known = aspects.get(videoId)
  if (known) return known
  const item = await client.item(videoId).catch(() => null)
  const video = item?.MediaSources?.[0]?.MediaStreams?.find((stream) => stream.Type === 'Video')
  const aspect = video?.Width && video?.Height ? video.Height / video.Width : 9 / 16
  aspects.set(videoId, aspect)
  return aspect
}

export interface GiphyMoment extends ClipRef {
  title: string
}

export function giphyGif(moment: GiphyMoment, origin: string, aspect: number, key?: string) {
  const id = clipId(moment, key)
  const image = (size: MediaSize) => {
    const width = SIZES[size].width
    const base = `${origin}/v1/media/${id}/${size}`
    return {
      url: `${base}.gif`,
      mp4: `${base}.mp4`,
      width: String(width),
      height: String(Math.round((width * aspect) / 2) * 2),
    }
  }
  return {
    type: 'gif',
    id,
    url: `${origin}/v1/media/${id}/original.gif`,
    title: moment.title,
    images: { original: image('original'), fixed_width: image('fixed_width') },
  }
}

export function momentTitle(text: string, titleName: string, season: number | null, episode: number | null): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const where = season != null && episode != null ? ` S${pad(season)}E${pad(episode)}` : ''
  return `${text.replace(/\s+/g, ' ').trim()} · ${titleName}${where}`
}
