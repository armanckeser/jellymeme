import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let dataDir: string
let db: import('../db').DB
let build: typeof import('./build')

const HOUR = 60 * 60 * 1000

function insertCut(id: string, createdAt: number) {
  db.prepare(
    'INSERT INTO montage (id, title_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id, 'show', id, createdAt, createdAt)
}

beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), 'jellymeme-owner-'))
  process.env.JELLYMEME_DATA = dataDir
  db = (await import('../db')).getDb()
  build = await import('./build')
  db.prepare('INSERT INTO title (id, name, kind) VALUES (?, ?, ?)').run('show', 'Show', 'Series')
})

afterAll(async () => {
  db.close()
  await rm(dataDir, { recursive: true, force: true })
})

describe('demo cuts', () => {
  it('lists only the cuts a visitor made, and every cut outside the demo', () => {
    const now = 10 * HOUR
    insertCut('mine', now)
    insertCut('theirs', now)
    build.claimMontage('mine', 'visitor-a', 24 * HOUR, now)
    build.claimMontage('theirs', 'visitor-b', 24 * HOUR, now)

    expect(build.listMontages('show', 'visitor-a').map((m) => m.id)).toEqual(['mine'])
    expect(build.listMontages(undefined, '').map((m) => m.id)).toEqual([])
    expect(build.listMontages('show').map((m) => m.id).sort()).toEqual(['mine', 'theirs'])
  })

  it('drops demo cuts older than the lifetime and keeps cuts made outside the demo', () => {
    insertCut('old-demo', 0)
    insertCut('own-library', 0)
    db.prepare('UPDATE montage SET owner = ? WHERE id = ?').run('visitor-c', 'old-demo')

    insertCut('fresh', 30 * HOUR)
    build.claimMontage('fresh', 'visitor-c', 24 * HOUR, 30 * HOUR)

    const ids = build.listMontages().map((m) => m.id)
    expect(ids).not.toContain('old-demo')
    expect(ids).toContain('own-library')
    expect(ids).toContain('fresh')
  })
})
