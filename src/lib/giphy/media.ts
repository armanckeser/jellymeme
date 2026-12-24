// Renders one moment as a GIF or a silent MP4, the first time someone asks for it, then serves it from the
// size-bounded artefact cache. Concurrent requests for the same file share one render (cachedArtefact).
import { join } from 'node:path'
import { audioStreamFor } from '@/lib/jellyfin/audio'
import type { JellyfinClient } from '@/lib/jellyfin/client'
import { DEFAULT_LOOK } from '@/lib/montage/types'
import { cachedArtefact, isCached, type ArtefactSpec } from '@/lib/render/cache'
import { writeCaptionFile } from '@/lib/render/caption'
import { cleanUp, encodeSegment, makeWorkDir, toGif, toStill } from '@/lib/render/ffmpeg'
import { GIPHY_DIR } from '@/lib/render/paths'
import type { ClipRef } from './clip-id'

export const SIZES = { original: { width: 480, fps: 12 }, fixed_width: { width: 200, fps: 10 } } as const
export type MediaSize = keyof typeof SIZES
export type MediaFormat = 'gif' | 'mp4' | 'jpg'

/** A clip never runs past this, whatever the matched dialogue window was. */
export const MAX_CLIP_MS = 10_000

export async function mediaPath(
  id: string,
  ref: ClipRef,
  size: MediaSize,
  format: MediaFormat,
  client: JellyfinClient,
): Promise<string> {
  const { width, fps } = SIZES[size]
  const startMs = ref.startMs
  const endMs = Math.min(ref.endMs, startMs + MAX_CLIP_MS)

  const spec: ArtefactSpec = { directory: GIPHY_DIR, key: `${id}-${size}`, extension: format }

  if (format === 'gif' && !(await isCached(spec))) {
    // Made from the MP4, which the result grid has usually asked for already. Waited for outside cachedArtefact:
    // GIFs that hold the render slots while their MP4s queue for one would wait on each other forever.
    const clip = await mediaPath(id, ref, size, 'mp4', client)
    return cachedArtefact(spec, (outputPath) => toGif(clip, outputPath, { fps, maxWidth: width }))
  }

  return cachedArtefact(spec, async (outputPath) => {
    // The first frame, uncaptioned.
    if (format === 'jpg') {
      const input = client.segmentUrl(ref.videoId, startMs, width, `giphy-${id}-still`)
      return toStill(input, outputPath, { frameMs: 0, maxWidth: width, jpeg: true })
    }
    const workDir = await makeWorkDir()
    try {
      const assPath = await writeCaptionFile(
        {
          caption: { mode: 'subtitle', text: '', look: DEFAULT_LOOK, lines: {} },
          videoId: ref.videoId,
          startMs,
          endMs,
          width,
        },
        client,
        new Map(),
        join(workDir, 'cap.ass'),
      )
      await encodeSegment(
        {
          input: client.segmentUrl(ref.videoId, startMs, width, `giphy-${id}`, await audioStreamFor(client, ref.videoId)),
          seek: 'positioned',
          startMs,
          endMs,
          assPath,
          silent: false,
        },
        { maxWidth: width, fps, stripAudio: true },
        outputPath,
      )
    } finally {
      await cleanUp(workDir)
    }
  })
}
