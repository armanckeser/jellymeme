import { afterEach, describe, expect, it, vi } from 'vitest'
import { signInToJellyfin } from './client'

afterEach(() => vi.unstubAllGlobals())

describe('signInToJellyfin', () => {
  it('returns the user token and name, posting to the server without a trailing slash', async () => {
    const fetchMock = vi.fn(async (_url: string) =>
      Response.json({ AccessToken: 'user-token', User: { Name: 'Alex' } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    expect(await signInToJellyfin('http://jf:8096/', 'alex', 'pw')).toEqual({
      token: 'user-token',
      userName: 'Alex',
    })
    expect(fetchMock.mock.calls[0][0]).toBe('http://jf:8096/Users/AuthenticateByName')
  })

  it('says the username and password were wrong instead of a bare status code', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 401 })))
    await expect(signInToJellyfin('http://jf:8096', 'alex', 'nope')).rejects.toThrow(
      'did not accept that username and password',
    )
  })
})
