import { handler, serveFile } from '@/lib/api'
import { readClipId } from '@/lib/giphy/clip-id'
import { giphyError } from '@/lib/giphy/gif'
import { mediaPath, SIZES, type MediaFormat, type MediaSize } from '@/lib/giphy/media'
import { requireJellyfinClient } from '@/lib/jellyfin/server'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string; file: string }> }

/**
 * GET /v1/media/{id}/{original|fixed_width}.{gif|mp4}. No api_key: chat apps fetch these anonymously, and
 * the signed id is what keeps the rest of the library out of reach.
 */
export const GET = handler(async (request: Request, { params }: Ctx) => {
  const { id, file } = await params
  const [size, format] = file.split('.') as [MediaSize, MediaFormat]
  const ref = readClipId(id)
  if (!ref || !(size in SIZES) || (format !== 'gif' && format !== 'mp4')) return giphyError(404, 'Not found')

  const path = await mediaPath(id, ref, size, format, requireJellyfinClient())
  return serveFile(request, path, {
    contentType: format === 'gif' ? 'image/gif' : 'video/mp4',
    filename: `${id}-${size}.${format}`,
    disposition: 'inline',
    cacheControl: 'public, max-age=31536000, immutable',
  })
})
