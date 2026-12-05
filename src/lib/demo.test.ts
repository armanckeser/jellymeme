import { describe, expect, it } from 'vitest'
import { DEMO_LIMITS, blockedInDemo, demoExportProblem, takeDemoExport } from './demo'

describe('demo mode', () => {
  it('keeps visitors away from the setup pages', () => {
    expect(blockedInDemo('GET', '/settings')).toBe(true)
    expect(blockedInDemo('GET', '/add')).toBe(true)
  })

  it('refuses a new Jellyfin connection, re-indexing and deleting a title', () => {
    expect(blockedInDemo('POST', '/api/connection')).toBe(true)
    expect(blockedInDemo('DELETE', '/api/connection')).toBe(true)
    expect(blockedInDemo('POST', '/api/library')).toBe(true)
    expect(blockedInDemo('POST', '/api/library/abc')).toBe(true)
    expect(blockedInDemo('DELETE', '/api/library/abc')).toBe(true)
    expect(blockedInDemo('GET', '/api/connection/discover')).toBe(true)
    expect(blockedInDemo('GET', '/api/connection/users')).toBe(true)
  })

  it('leaves reading the library, searching and cutting open', () => {
    expect(blockedInDemo('GET', '/api/library')).toBe(false)
    expect(blockedInDemo('GET', '/api/library/abc')).toBe(false)
    expect(blockedInDemo('GET', '/')).toBe(false)
    expect(blockedInDemo('POST', '/api/montage')).toBe(false)
    expect(blockedInDemo('POST', '/api/montage/abc/render')).toBe(false)
    expect(blockedInDemo('GET', '/address')).toBe(false)
  })
})

describe('demo export limits', () => {
  it('refuses a cut with too many clips or too many seconds', () => {
    expect(demoExportProblem([5_000, 5_000, 5_000])).toBeNull()
    expect(demoExportProblem([1_000, 1_000, 1_000, 1_000])).toMatch('3 clips')
    expect(demoExportProblem([16_000])).toBeNull()
    expect(demoExportProblem([20_000, 11_000])).toMatch('30 seconds')
  })

  it('stops one visitor after the hourly allowance and lets them back an hour later', () => {
    const visitor = 'visitor-a'
    for (let i = 0; i < DEMO_LIMITS.rendersPerHour; i++) expect(takeDemoExport(visitor, 1_000)).toBe(true)
    expect(takeDemoExport(visitor, 2_000)).toBe(false)
    expect(takeDemoExport('visitor-b', 2_000)).toBe(true)
    expect(takeDemoExport(visitor, 1_000 + 60 * 60 * 1000)).toBe(true)
  })
})
