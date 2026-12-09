import { describe, expect, it } from 'vitest'
import { homeOnly } from './reach'

describe('homeOnly', () => {
  it('flags addresses Discord and Slack cannot fetch', () => {
    for (const host of ['localhost', 'jellymeme', '192.168.1.20', '10.1.2.3', '172.20.1.1', '100.100.1.2', 'nas.local', 'box.tail1234.ts.net', '[::1]'])
      expect(homeOnly(host), host).toBe(true)
  })

  it('leaves public names and addresses alone', () => {
    for (const host of ['jellymeme.example.com', '203.0.113.7', '172.32.0.1', 'local.example.org'])
      expect(homeOnly(host), host).toBe(false)
  })
})
