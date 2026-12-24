import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { proxy } from './proxy'

const statusOf = async (path: string) => (await proxy(new NextRequest(`http://server${path}`))).status

describe('with a password set and nobody signed in', () => {
  beforeEach(() => vi.stubEnv('AUTH_PASSWORD', 'hunter2'))
  afterEach(() => vi.unstubAllEnvs())

  it('opens the links people paste into chats', async () => {
    expect(await statusOf('/v1/renders/some-id.gif')).toBe(200)
    expect(await statusOf('/v1/media/some-id/original.gif')).toBe(200)
  })

  it('keeps everything about an export behind the password except the file itself', async () => {
    expect(await statusOf('/api/render/some-id/file')).toBe(401)
    expect(await statusOf('/api/render/some-id')).toBe(401)
    expect(await statusOf('/montage/some-id')).toBe(307)
  })
})
