import { EventEmitter } from 'node:events'
import { afterEach, describe, expect, it, vi } from 'vitest'

const fork = vi.hoisted(() => vi.fn())
vi.mock('node:child_process', async (original) => ({ ...(await original<object>()), fork }))

/** Answers like scripts/embed-worker.mjs, without the model. */
function fakeWorker() {
  const child = Object.assign(new EventEmitter(), {
    unref: () => {},
    kill: () => {},
    send: ({ id, texts }: { id: number; texts: string[] }) => {
      setImmediate(() => child.emit('message', { id, vectors: texts.map(() => [1, 0]) }))
    },
  })
  return child
}

describe('the embedding worker', () => {
  afterEach(() => vi.resetModules())

  // Next gives instrumentation.ts its own copy of embed.ts, so the model warmed at startup has to be found
  // by the copy that serves searches.
  it('is shared by every copy of the module', async () => {
    fork.mockImplementation(fakeWorker)

    const atStartup = await import('./embed')
    await atStartup.warmUpEmbedder()
    vi.resetModules()
    const inARoute = await import('./embed')
    expect(inARoute.embed).not.toBe(atStartup.embed)

    expect(await inARoute.embedOne('a line')).toEqual(Float32Array.from([1, 0]))
    expect(fork).toHaveBeenCalledTimes(1)
  })
})
