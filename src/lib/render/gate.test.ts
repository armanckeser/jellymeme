import { describe, expect, it } from 'vitest'
import { createGate } from './gate'

const tick = () => new Promise((resolve) => setTimeout(resolve, 5))

describe('ffmpeg gate', () => {
  it('never runs more tasks at once than the limit, including callers that arrive mid-run', async () => {
    const gate = createGate(2)
    let running = 0
    let peak = 0
    const task = async () => {
      running++
      peak = Math.max(peak, running)
      await tick()
      running--
    }
    const first = Array.from({ length: 4 }, () => gate(task))
    await tick()
    const late = Array.from({ length: 4 }, () => gate(task))
    await Promise.all([...first, ...late])
    expect(peak).toBe(2)
  })

  it('frees the slot when a task throws', async () => {
    const gate = createGate(1)
    await expect(gate(() => Promise.reject(new Error('ffmpeg died')))).rejects.toThrow('ffmpeg died')
    await expect(gate(async () => 'next')).resolves.toBe('next')
  })
})
