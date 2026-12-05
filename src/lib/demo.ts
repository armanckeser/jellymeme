// A public demo runs one fixed library for strangers. With DEMO_MODE=1 nobody can point the app at another
// Jellyfin server, re-read or delete a title, or open the pages that do those things (src/proxy.ts).

export function demoMode(): boolean {
  return process.env.DEMO_MODE === '1'
}

const SETUP_PAGES = ['/settings', '/add']
const SETUP_APIS = ['/api/connection', '/api/library']

export function blockedInDemo(method: string, pathname: string): boolean {
  const under = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  if (SETUP_PAGES.some(under)) return true
  // Sign-in helpers reach any address a caller names, so a public demo never offers them.
  if (pathname.startsWith('/api/connection/')) return true
  return method !== 'GET' && method !== 'HEAD' && SETUP_APIS.some(under)
}

// What one demo export may cost. Exports are the heavy renders; previews stay short on their own.
export const DEMO_LIMITS = { maxWidth: 480, fps: 12, clips: 3, totalMs: 30_000, rendersPerHour: 20 }

export function demoExportProblem(clipLengthsMs: number[]): string | null {
  if (clipLengthsMs.length > DEMO_LIMITS.clips) return `The demo exports up to ${DEMO_LIMITS.clips} clips.`
  const total = clipLengthsMs.reduce((sum, ms) => sum + ms, 0)
  if (total > DEMO_LIMITS.totalMs) return `The demo exports up to ${DEMO_LIMITS.totalMs / 1000} seconds.`
  return null
}

const HOUR = 60 * 60 * 1000
const recentExports = new Map<string, number[]>()

/** Counts an export against the visitor's hourly allowance; false once it is used up. */
export function takeDemoExport(visitor: string, now = Date.now()): boolean {
  if (recentExports.size > 10_000) recentExports.clear()
  const recent = (recentExports.get(visitor) ?? []).filter((at) => now - at < HOUR)
  if (recent.length >= DEMO_LIMITS.rendersPerHour) {
    recentExports.set(visitor, recent)
    return false
  }
  recentExports.set(visitor, [...recent, now])
  return true
}

// Strangers share one demo database, so each browser gets a random visitor id and sees only its own cuts.
// Cut ids are random UUIDs, so hiding them from the lists keeps one visitor's cuts away from the next.
export const VISITOR_COOKIE = 'jellymeme-visitor'
export const DEMO_CUT_LIFETIME_MS = 24 * 60 * 60 * 1000
