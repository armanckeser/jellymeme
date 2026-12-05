// Build-time seeding for the demo image: finishes Jellyfin's first-run wizard, adds the films library, makes
// an API key for Jellymeme, then has Jellymeme index every film. Both servers stop afterwards; the image
// keeps their databases, so the demo starts with a searchable library and no setup.
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'

const JF = 'http://127.0.0.1:8096'
const JM = 'http://127.0.0.1:8080'
const AUTH = 'MediaBrowser Client="jellymeme-demo-seed", Device="build", DeviceId="build", Version="1.0"'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitFor(what, check, timeoutMs = 600_000) {
  const until = Date.now() + timeoutMs
  for (;;) {
    try {
      if (await check()) return
    } catch {}
    if (Date.now() > until) throw new Error(`Timed out waiting for ${what}`)
    console.log(`waiting for ${what}`)
    await sleep(2000)
  }
}

async function call(base, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (base === JF) headers.Authorization = token ? `${AUTH}, Token="${token}"` : AUTH
  const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${(await res.text()).slice(0, 300)}`)
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

mkdirSync('/tmp/jellyfin', { recursive: true })
const jellyfin = spawn(
  '/usr/bin/jellyfin',
  [
    '--datadir', '/demo/jellyfin/data', '--configdir', '/demo/jellyfin/config',
    '--cachedir', '/tmp/jellyfin/cache', '--logdir', '/tmp/jellyfin/log',
    '--webdir', '/usr/share/jellyfin/web', '--ffmpeg', '/usr/lib/jellyfin-ffmpeg/ffmpeg',
  ],
  { stdio: 'ignore' },
)

try {
  // While it migrates, Jellyfin answers every path with an HTML status page, so wait for real JSON.
  await waitFor('Jellyfin', async () => {
    const res = await fetch(`${JF}/System/Info/Public`)
    return res.ok && 'StartupWizardCompleted' in (await res.json())
  })

  const password = randomBytes(24).toString('hex')
  await call(JF, '/Startup/Configuration', {
    method: 'POST',
    body: { UICulture: 'en-US', MetadataCountryCode: 'US', PreferredMetadataLanguage: 'en' },
  })
  await call(JF, '/Startup/User')
  await call(JF, '/Startup/User', { method: 'POST', body: { Name: 'demo', Password: password } })
  await call(JF, '/Startup/RemoteAccess', {
    method: 'POST',
    body: { EnableRemoteAccess: true, EnableAutomaticPortMapping: false },
  })
  await call(JF, '/Startup/Complete', { method: 'POST' })

  const { AccessToken: token } = await call(JF, '/Users/AuthenticateByName', {
    method: 'POST',
    body: { Username: 'demo', Pw: password },
  })

  await call(JF, '/Library/VirtualFolders?name=Films&collectionType=movies&paths=%2Fdemo%2Ffilms&refreshLibrary=true', {
    method: 'POST',
    body: { LibraryOptions: {} },
    token,
  })
  // The scan that adding a library starts can finish before the folder is registered, so ask again.
  await call(JF, '/Library/Refresh', { method: 'POST', token })
  await waitFor('the library scan', async () => {
    const items = await call(JF, '/Items?IncludeItemTypes=Movie&Recursive=true', { token })
    console.log(`films found: ${items.TotalRecordCount}`)
    return items.TotalRecordCount >= 4
  })

  await call(JF, '/Auth/Keys?app=jellymeme-demo', { method: 'POST', token })
  const keys = await call(JF, '/Auth/Keys', { token })
  const apiKey = keys.Items.find((k) => k.AppName === 'jellymeme-demo').AccessToken
  writeFileSync('/demo/jellyfin/api-key', apiKey)

  const jellymeme = spawn('npm', ['run', 'start'], {
    stdio: 'ignore',
    env: { ...process.env, PORT: '8080', JELLYFIN_URL: JF, JELLYFIN_API_KEY: apiKey, DEMO_MODE: '' },
  })
  try {
    await waitFor('Jellymeme', async () => (await fetch(`${JM}/api/health`)).ok)
    const remote = await call(JM, '/api/titles')
    const titleIds = (remote.titles ?? remote).map((t) => t.id ?? t.Id)
    console.log(`indexing ${titleIds.length} films`)
    await call(JM, '/api/library', { method: 'POST', body: { titleIds } })
    await waitFor('indexing', async () => {
      const library = await call(JM, '/api/library')
      const titles = library.titles ?? library
      const done = titles.filter((t) => t.lineCount > 0)
      console.log(`indexed ${done.length} of ${titleIds.length}`)
      return done.length === titleIds.length
    }, 1_800_000)
  } finally {
    jellymeme.kill()
  }
} finally {
  jellyfin.kill()
}
