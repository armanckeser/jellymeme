import { describe, expect, it } from 'vitest'
import type { MediaSource, MediaStream } from '@/lib/jellyfin/types'
import { originalOf } from './source'

const stream = (Index: number, Type: MediaStream['Type'], extra: Partial<MediaStream> = {}): MediaStream => ({
  Index,
  Type,
  Codec: null,
  Language: null,
  DisplayTitle: null,
  IsDefault: false,
  IsForced: false,
  IsExternal: false,
  IsTextSubtitleStream: false,
  ...extra,
})

const SDR = { VideoRange: 'SDR', VideoRangeType: 'SDR', BitDepth: 8, Width: 1920, Height: 804 }

const read = (video: Partial<MediaStream>, ...others: MediaStream[]) => {
  const source: MediaSource = {
    Id: 'source',
    Path: null,
    Container: 'mkv',
    MediaStreams: [...others, stream(1, 'Video', { ...SDR, ...video })],
  }
  return originalOf([source])
}

describe('originalOf', () => {
  it('reads plain SDR straight from the file', () => {
    expect(read({ ColorSpace: 'bt709' })).toEqual({ mediaSourceId: 'source', audioTrack: 0, matrix: undefined })
    expect(read({ ColorSpace: 'bt709', ColorTransfer: 'bt709', BitDepth: 10 })).not.toBeNull()
  })

  it.each<[string, Partial<MediaStream>]>([
    ['HDR10', { VideoRange: 'HDR', VideoRangeType: 'HDR10' }],
    ['Dolby Vision over SDR', { VideoRangeType: 'DOVIWithSDR' }],
    ['a range Jellyfin does not know', { VideoRange: 'Unknown', VideoRangeType: 'Unknown' }],
    ['a server too old to say', { VideoRange: undefined, VideoRangeType: undefined }],
    ['wide colour called SDR', { ColorSpace: 'bt2020nc' }],
    ['ten bits without a transfer tag', { BitDepth: 10 }],
    ['interlaced video', { IsInterlaced: true }],
    ['anamorphic video', { IsAnamorphic: true }],
    ['4K', { Width: 3840, Height: 2160 }],
    ['an unknown size', { Width: null }],
  ])('leaves %s to Jellyfin', (_name, video) => {
    expect(read(video)).toBeNull()
  })

  it('leaves a video Jellyfin says nothing about to Jellyfin', () => {
    expect(originalOf(null)).toBeNull()
    expect(originalOf([])).toBeNull()
  })

  it('assumes the colours players assume when the file names none', () => {
    expect(read({})?.matrix).toBe('bt709')
    expect(read({ Width: 720, Height: 480 })?.matrix).toBe('bt601')
  })

  // Jellyfin numbers an external subtitle file 0 and moves everything else up, so its index is not ffmpeg's.
  it('finds the English track among the audio tracks, past a dub and an external subtitle', () => {
    const subtitle = stream(0, 'Subtitle', { IsExternal: true })
    const dub = stream(2, 'Audio', { Language: 'fra', IsDefault: true })
    const english = stream(3, 'Audio', { Language: 'eng' })
    expect(read({}, english, subtitle, dub)?.audioTrack).toBe(1)
    expect(read({}, subtitle, dub)?.audioTrack).toBe(0)
  })
})
