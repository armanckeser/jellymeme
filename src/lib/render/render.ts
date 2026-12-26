import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { getDb } from '@/lib/db'
import { JellyfinClient } from '@/lib/jellyfin/client'
import type { Cue } from '@/lib/subtitles/parse'
import { writeCaptionFile } from './caption'
import {
  cleanUp,
  concatSegments,
  encodeSegment,
  ensureDir,
  fileSize,
  makeWorkDir,
  toGif,
  toStill,
  toWebm,
  RenderError,
} from './ffmpeg'
import { RENDER_DIR } from './paths'
import { PARALLEL_CLIPS, readVideo } from './source'
import {
  activeMatch,
  clipBounds,
  isStillFormat,
  resolveCaption,
  type Montage,
  type RenderSettings,
} from '@/lib/montage/types'

export interface RenderRecord {
  id: string
  montageId: string
  status: 'queued' | 'running' | 'done' | 'error'
  progress: number
  stage: string
  format: string
  filePath: string | null
  fileSize: number | null
  error: string | null
  createdAt: number
  updatedAt: number
}

interface RenderRow {
  id: string
  montage_id: string
  status: RenderRecord['status']
  progress: number
  stage: string
  format: string
  file_path: string | null
  file_size: number | null
  error: string | null
  created_at: number
  updated_at: number
}

const rowToRecord = (r: RenderRow): RenderRecord => ({
  id: r.id,
  montageId: r.montage_id,
  status: r.status,
  progress: r.progress,
  stage: r.stage,
  format: r.format,
  filePath: r.file_path,
  fileSize: r.file_size,
  error: r.error,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

export function getRender(id: string): RenderRecord | null {
  const row = getDb().prepare('SELECT * FROM render WHERE id = ?').get(id) as RenderRow | undefined
  return row ? rowToRecord(row) : null
}

export function latestRenderFor(montageId: string): RenderRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM render WHERE montage_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(montageId) as RenderRow | undefined
  return row ? rowToRecord(row) : null
}

function updateRender(id: string, patch: Partial<RenderRow>) {
  const fields = Object.keys(patch)
  if (fields.length === 0) return
  getDb()
    .prepare(
      `UPDATE render SET ${fields.map((f) => `${f} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
    )
    .run(...fields.map((f) => (patch as Record<string, unknown>)[f]), Date.now(), id)
}

interface Span {
  startMs: number
  endMs: number
}

/**
 * The few frames of a cut around the one a still freezes, so nothing else has to be encoded.
 *
 * `frameMs` counts from the start of the finished cut. Past its end means the last frame.
 */
export function momentOf<T extends Span>(spans: T[], { frameMs, fps }: Pick<RenderSettings, 'frameMs' | 'fps'>): T {
  const frames = Math.ceil(2000 / fps)
  let left = frameMs
  let index = 0
  while (index < spans.length - 1 && left >= spans[index].endMs - spans[index].startMs) {
    left -= spans[index].endMs - spans[index].startMs
    index++
  }
  const span = spans[index]
  const startMs = Math.max(span.startMs, Math.min(span.startMs + left, span.endMs - frames))
  return { ...span, startMs, endMs: startMs + frames }
}

/**
 * Renders a montage to a single file.
 *
 * Each clip is encoded to a normalised segment read straight from Jellyfin over
 * HTTP, a few at a time, then the segments are concatenated with a stream copy. GIF and WebM are
 * produced by converting the assembled MP4, so the expensive per-clip work
 * happens exactly once regardless of output format.
 */
export async function runRender(
  renderId: string,
  montage: Montage,
  settings: RenderSettings,
  client: JellyfinClient,
): Promise<void> {
  const workDir = await makeWorkDir()
  const cueCache = new Map<string, Cue[]>()

  try {
    updateRender(renderId, { status: 'running', stage: 'preparing', progress: 0 })
    await ensureDir(RENDER_DIR)

    const usable = montage.clips.flatMap((clip) => {
      const match = activeMatch(clip)
      const bounds = clipBounds(clip)
      return match && bounds ? [{ clip, videoId: match.videoId, ...bounds }] : []
    })
    if (usable.length === 0) {
      throw new RenderError('No clips have a matched scene to render')
    }
    const still = isStillFormat(settings.format)
    const renderable = still ? [momentOf(usable, settings)] : usable

    // One after another: clips of one video share its subtitles, and Jellyfin stalls on being asked twice at once.
    const captions: (string | undefined)[] = []
    for (const [i, { clip, videoId, startMs, endMs }] of renderable.entries()) {
      captions.push(
        await writeCaptionFile(
          {
            caption: resolveCaption(clip, montage.caption),
            videoId,
            startMs,
            endMs,
            width: settings.maxWidth,
          },
          client,
          cueCache,
          join(workDir, `cap-${i}.ass`),
        ),
      )
    }

    const segmentPaths = renderable.map((_, i) => join(workDir, `seg-${String(i).padStart(3, '0')}.mp4`))
    let next = 0
    let done = 0
    const encodeClips = async () => {
      while (next < renderable.length) {
        const i = next++
        const { clip, videoId, startMs, endMs } = renderable[i]
        await readVideo(
          client,
          {
            videoId,
            startMs,
            maxWidth: settings.maxWidth,
            session: `render-${renderId}-${i}`,
          },
          (source) =>
            encodeSegment(
              { ...source, endMs, assPath: captions[i], silent: clip.muted },
              { maxWidth: settings.maxWidth, fps: settings.fps, stripAudio: settings.stripAudio },
              segmentPaths[i],
            ),
        ).catch((error) => {
          next = renderable.length
          throw error
        })
        done++
        updateRender(renderId, {
          stage: `encoded ${done} of ${renderable.length} clips`,
          // Encoding is ~85% of the work; the tail is concat and conversion.
          progress: (done / renderable.length) * 0.85,
        })
      }
    }
    updateRender(renderId, { stage: `encoded 0 of ${renderable.length} clips` })
    // Settled rather than all, so a failure doesn't delete the work folder under clips still being encoded.
    const workers = await Promise.allSettled(Array.from({ length: PARALLEL_CLIPS }, encodeClips))
    const failed = workers.find((worker) => worker.status === 'rejected')
    if (failed) throw failed.reason

    updateRender(renderId, { stage: 'joining clips', progress: 0.88 })
    const joinedPath = join(workDir, 'joined.mp4')
    await concatSegments(segmentPaths, joinedPath, workDir)

    const outputPath = join(RENDER_DIR, `${renderId}.${settings.format}`)

    if (still) {
      updateRender(renderId, { stage: 'grabbing frame', progress: 0.92 })
      await toStill(joinedPath, outputPath, {
        frameMs: 0,
        maxWidth: settings.maxWidth,
        jpeg: settings.format === 'jpg',
      })
    } else if (settings.format === 'gif') {
      updateRender(renderId, { stage: 'building gif palette', progress: 0.92 })
      await toGif(joinedPath, outputPath, { fps: settings.fps, maxWidth: settings.maxWidth })
    } else if (settings.format === 'webm') {
      updateRender(renderId, { stage: 'encoding webm', progress: 0.92 })
      await toWebm(joinedPath, outputPath, settings.stripAudio)
    } else {
      updateRender(renderId, { stage: 'finalising', progress: 0.95 })
      await concatSegments([joinedPath], outputPath, workDir)
    }

    updateRender(renderId, {
      status: 'done',
      stage: 'done',
      progress: 1,
      file_path: outputPath,
      file_size: await fileSize(outputPath),
    })
  } catch (error) {
    updateRender(renderId, {
      status: 'error',
      stage: 'failed',
      error: error instanceof Error ? error.message : String(error),
    })
  } finally {
    await cleanUp(workDir)
  }
}

/** Creates the render row and kicks the job off without blocking the request. */
export function startRender(
  montage: Montage,
  settings: RenderSettings,
  client: JellyfinClient,
): RenderRecord {
  const id = randomUUID()
  const now = Date.now()

  getDb()
    .prepare(
      `INSERT INTO render (id, montage_id, status, progress, stage, format, created_at, updated_at)
       VALUES (?, ?, 'queued', 0, 'queued', ?, ?, ?)`,
    )
    .run(id, montage.id, settings.format, now, now)

  void runRender(id, montage, settings, client)

  return getRender(id)!
}
