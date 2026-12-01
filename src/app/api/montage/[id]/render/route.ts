import { getMontage } from '@/lib/montage/build'
import { requireJellyfinClient } from '@/lib/jellyfin/server'
import { latestRenderFor, startRender } from '@/lib/render/render'
import { DEFAULT_RENDER_SETTINGS, clipBounds, isStillFormat, type RenderSettings } from '@/lib/montage/types'
import { DEMO_LIMITS, demoExportProblem, demoMode, takeDemoExport } from '@/lib/demo'
import { fail, handler, json } from '@/lib/api'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ id: string }> }

const FORMATS = new Set(['mp4', 'gif', 'webm', 'png', 'jpg'])

export const GET = handler(async (_request: Request, { params }: Ctx) => {
  const { id } = await params
  return json({ render: latestRenderFor(id) })
})

export const POST = handler(async (request: Request, { params }: Ctx) => {
  const { id } = await params
  const montage = getMontage(id)
  if (!montage) return fail('Montage not found', 404)

  const body = (await request.json().catch(() => ({}))) as Partial<RenderSettings>

  const format = body.format ?? DEFAULT_RENDER_SETTINGS.format
  if (!FORMATS.has(format)) return fail(`Unsupported output format: ${format}`)

  const still = isStillFormat(format)

  const settings: RenderSettings = {
    format,
    // GIFs get big fast, so clamp harder than video.
    maxWidth: Math.min(Math.max(body.maxWidth ?? (format === 'gif' ? 480 : 720), 160), 1920),
    fps: Math.min(Math.max(body.fps ?? (format === 'gif' ? 15 : 24), 5), 60),
    // A still has no audio to strip, and a GIF never carries any.
    stripAudio: still || (body.stripAudio ?? format === 'gif'),
    frameMs: Math.max(0, body.frameMs ?? 0),
  }

  if (demoMode()) {
    const lengths = montage.clips.flatMap((clip) => {
      const bounds = clipBounds(clip)
      return bounds ? [bounds.endMs - bounds.startMs] : []
    })
    const problem = demoExportProblem(lengths)
    if (problem) return fail(problem)
    // The last hop is the one the demo's own reverse proxy added; earlier entries are whatever the client sent.
    const visitor = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
    if (!takeDemoExport(visitor)) return fail(`The demo allows ${DEMO_LIMITS.rendersPerHour} exports an hour. Try again later.`, 429)
    settings.maxWidth = Math.min(settings.maxWidth, DEMO_LIMITS.maxWidth)
    settings.fps = Math.min(settings.fps, DEMO_LIMITS.fps)
  }

  const client = requireJellyfinClient()
  return json({ render: startRender(montage, settings, client) })
})
