import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/db', () => ({ getConfig: () => null, setConfig: () => {} }))
const { clipId, readClipId } = await import('./clip-id')

const ref = { videoId: '4be296748c71dacdc14112928f0edac8', startMs: 27000, endMs: 42000 }

describe('clip ids', () => {
  it('round-trips a moment', () => {
    expect(readClipId(clipId(ref, 'k1'), 'k1')).toEqual(ref)
  })

  it('refuses an id signed by another server or edited to point elsewhere', () => {
    const id = clipId(ref, 'k1')
    expect(readClipId(id, 'k2')).toBeNull()
    const other = clipId({ ...ref, startMs: 0 }, 'k1').split('.')[0]
    expect(readClipId(`${other}.${id.split('.')[1]}`, 'k1')).toBeNull()
    expect(readClipId('garbage', 'k1')).toBeNull()
  })
})
