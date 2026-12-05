import { afterEach, describe, expect, it, vi } from 'vitest'

// The broadcast answers with the LAN address of one server; the same server also answers on localhost.
vi.mock('node:dgram', () => ({
  createSocket: () => {
    const handlers: Record<string, (msg: Buffer) => void> = {}
    return {
      on: (event: string, fn: (msg: Buffer) => void) => (handlers[event] = fn),
      bind: (cb: () => void) => cb(),
      setBroadcast: () => {},
      send: () => handlers.message?.(Buffer.from(JSON.stringify({ Address: 'http://192.0.2.5:8096' }))),
      close: () => {},
    }
  },
}))

afterEach(() => vi.unstubAllGlobals())

describe('discoverServers', () => {
  it('lists a server once even when it answers on its LAN address and on localhost', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.startsWith('http://192.0.2.5') || url.startsWith('http://localhost')
          ? Response.json({ ServerName: 'Living Room', Version: '10.11.7' })
          : Promise.reject(new Error('unreachable')),
      ),
    )
    const { discoverServers } = await import('./signin')
    const pending = discoverServers()
    await vi.runAllTimersAsync()
    vi.useRealTimers()

    expect(await pending).toEqual([{ name: 'Living Room', address: 'http://192.0.2.5:8096', version: '10.11.7' }])
  })
})
