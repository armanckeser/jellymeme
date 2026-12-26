import { handler, serveFile } from '@/lib/api'
import { readClipId } from '@/lib/giphy/clip-id'
import { giphyError } from '@/lib/giphy/gif'
import { hasQuickStill, mediaPath, SIZES, type MediaFormat, type MediaSize } from '@/lib/giphy/media'
import { requireJellyfinClient } from '@/lib/jellyfin/server'

export const runtime = 'nodejs'

const CONTENT_TYPES: Record<string, string> = { gif: 'image/gif', mp4: 'video/mp4', jpg: 'image/jpeg' }

type Ctx = { params: Promise<{ id: string; file: string }> }

/**
 * GET /v1/media/{id}/{original|fixed_width}.{gif|mp4|jpg}, where jpg is the first frame. No api_key: chat apps fetch these anonymously, and
 * the signed id is what keeps the rest of the library out of reach. A jpg asked for with ?quick is a 404 when
 * it would take as long as the clip.
 */
export const GET = handler(async (request: Request, { params }: Ctx) => {
  const { id, file } = await params
  const [size, format] = file.split('.') as [MediaSize, MediaFormat]
  const ref = readClipId(id)
  if (!ref || !(size in SIZES) || !CONTENT_TYPES[format]) return giphyError(404, 'Not found')

  const client = requireJellyfinClient()
  if (format === 'jpg' && new URL(request.url).searchParams.has('quick') && !(await hasQuickStill(id, ref, size, client))) {
    return giphyError(404, 'Only the clip is available')
  }

  const path = await mediaPath(id, ref, size, format, client)
  return serveFile(request, path, {
    contentType: CONTENT_TYPES[format],
    filename: `${id}-${size}.${format}`,
    disposition: 'inline',
    cacheControl: 'public, max-age=31536000, immutable',
  })
})
