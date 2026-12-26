import { describe, expect, it } from 'vitest'
import { momentOf } from './render'

// A cut of three clips: 0 to 3 s, 3 to 5 s and 5 to 9 s of the finished video.
const cut = [
  { id: 'a', startMs: 100_000, endMs: 103_000 },
  { id: 'b', startMs: 50_000, endMs: 52_000 },
  { id: 'c', startMs: 7_000, endMs: 11_000 },
]
const at = (frameMs: number) => momentOf(cut, { frameMs, fps: 24 })

describe('momentOf', () => {
  it('finds the clip on screen at that point of the finished cut', () => {
    expect(at(0)).toMatchObject({ id: 'a', startMs: 100_000 })
    expect(at(2_900)).toMatchObject({ id: 'a', startMs: 102_900 })
    expect(at(3_000)).toMatchObject({ id: 'b', startMs: 50_000 })
    expect(at(6_500)).toMatchObject({ id: 'c', startMs: 8_500 })
  })

  it('asks for a couple of frames, not the clip', () => {
    const { startMs, endMs } = at(1_000)
    expect(endMs - startMs).toBeLessThan(100)
  })

  it('freezes the last frame when the point is at or past the end', () => {
    for (const frameMs of [8_999, 9_000, 60_000]) {
      const { id, startMs, endMs } = at(frameMs)
      expect(id).toBe('c')
      expect(endMs).toBe(11_000)
      expect(startMs).toBeGreaterThan(10_900)
    }
  })
})
