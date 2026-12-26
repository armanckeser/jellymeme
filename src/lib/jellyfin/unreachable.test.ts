import { describe, expect, it } from 'vitest'
import { unreachable } from './unreachable'

describe('unreachable', () => {
  it.each(['http://localhost:8096', 'http://127.0.0.1:8096', 'https://LOCALHOST', 'http://[::1]:8096/jellyfin'])(
    'says what to type instead of %s',
    (address) => expect(unreachable(address)).toMatch(/Jellymeme container.*network IP/),
  )

  it.each(['http://192.0.2.5:8096', 'http://localhost.example.com', 'http://jellyfin:8096'])(
    'does not blame Docker for %s',
    (address) => expect(unreachable(address)).not.toContain('Docker'),
  )
})
