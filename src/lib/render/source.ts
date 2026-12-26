import 'server-only'
import { availableParallelism } from 'node:os'
import { audioStreamFor } from '@/lib/jellyfin/audio'
import { JellyfinClient } from '@/lib/jellyfin/client'
import type { MediaSource, MediaStream } from '@/lib/jellyfin/types'
import type { VideoInput } from './ffmpeg'
import { createGate } from './gate'

/** How many clips are encoded at once. More than four mostly makes each one slower. */
export const PARALLEL_CLIPS = Math.min(4, Math.max(2, availableParallelism()))

/** Jellyfin does half the work of a transcode, while it also serves the household. */
const transcodeGate = createGate(2)
const directGate = createGate(PARALLEL_CLIPS)

/** How long a decision about one video holds, so a replaced file or a passing error is looked at again. */
const REMEMBER_MS = 10 * 60_000

interface Original {
  mediaSourceId: string
  audioTrack: number
  matrix?: 'bt601' | 'bt709'
}

const originals = new Map<string, { until: number; original: Promise<Original | null> }>()

/**
 * How to read a video's original file, or null when Jellyfin has to convert it first.
 *
 * Only plain SDR qualifies, and anything unclear does not: HDR needs Jellyfin's tone mapping, interlaced and
 * anamorphic pictures its deinterlacing and scaling, and 4K is cheaper for its hardware than for our decoder.
 */
export function originalOf(sources: MediaSource[] | null | undefined): Original | null {
  const source = sources?.[0]
  const streams = (source?.MediaStreams ?? []).filter((s) => !s.IsExternal).sort((a, b) => a.Index - b.Index)
  const video = streams.find((s) => s.Type === 'Video')
  if (!source || !video || !isPlainSdr(video)) return null

  // Jellyfin counts external subtitle files in Index, so ffmpeg is given the track's place among audio tracks.
  // Without an English one Jellyfin plays the first, and so does this.
  const english = JellyfinClient.pickAudioStream([source])
  const audioTrack = streams.filter((s) => s.Type === 'Audio').findIndex((s) => s.Index === english)

  return {
    mediaSourceId: source.Id,
    audioTrack: Math.max(0, audioTrack),
    // An untagged file means what players assume for its size. Tagged ones describe themselves to ffmpeg.
    matrix: video.ColorSpace ? undefined : video.Height! >= 720 || video.Width! >= 1280 ? 'bt709' : 'bt601',
  }
}

function isPlainSdr(video: MediaStream): boolean {
  return (
    video.VideoRange === 'SDR' &&
    video.VideoRangeType === 'SDR' &&
    [undefined, null, 'bt709', 'smpte170m', 'bt470bg'].includes(video.ColorSpace) &&
    !video.ColorPrimaries?.startsWith('bt2020') &&
    // Ten bits without a word on brightness may be HDR that lost its tags.
    ((video.BitDepth ?? 0) <= 8 || Boolean(video.ColorTransfer)) &&
    !video.IsInterlaced &&
    !video.IsAnamorphic &&
    Boolean(video.Width && video.Height && video.Width <= 1920)
  )
}

function original(client: JellyfinClient, videoId: string): Promise<Original | null> {
  const key = `${client.baseUrl}/${videoId}`
  const known = originals.get(key)
  if (known && known.until > Date.now()) return known.original
  const found = client.item(videoId).then(
    (item) => originalOf(item.MediaSources),
    () => {
      originals.delete(key)
      return null
    },
  )
  originals.set(key, { until: Date.now() + REMEMBER_MS, original: found })
  return found
}

/** Whether a frame of this video takes a moment rather than a whole transcode. */
export const readsOriginal = async (client: JellyfinClient, videoId: string) =>
  (await original(client, videoId)) !== null

export interface ClipRead {
  videoId: string
  startMs: number
  maxWidth: number
  /** Keeps otherwise equal transcodes apart, see segmentUrl. */
  session: string
}

/**
 * Runs `encode` on a video from `startMs` on.
 *
 * Reads the original file when it is plain SDR, which skips waiting for a Jellyfin transcode that would only
 * be encoded a second time. Whatever goes wrong with that, `encode` runs again on the transcode, so it has to
 * overwrite its own output.
 */
export async function readVideo(
  client: JellyfinClient,
  { videoId, startMs, maxWidth, session }: ClipRead,
  encode: (input: VideoInput) => Promise<void>,
): Promise<void> {
  const direct = await original(client, videoId)
  if (direct) {
    const { mediaSourceId, audioTrack, matrix } = direct
    try {
      const input = client.streamUrl(videoId, mediaSourceId)
      return await directGate(() => encode({ input, seek: 'range', startMs, audioTrack, matrix }))
    } catch (error) {
      originals.set(`${client.baseUrl}/${videoId}`, { until: Date.now() + REMEMBER_MS, original: Promise.resolve(null) })
      // ffmpeg() has already taken the token out of the message.
      console.warn(`Could not read the original of ${videoId}, asking Jellyfin to convert it: ${(error as Error).message}`)
    }
  }
  const audio = await audioStreamFor(client, videoId)
  const input = client.segmentUrl(videoId, startMs, maxWidth, session, audio)
  await transcodeGate(() => encode({ input, seek: 'positioned', startMs }))
}
