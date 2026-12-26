// The steps Jellyfin's own clients take before a user is signed in: find servers on the network, list the
// users a server shows on its login screen, and Quick Connect. None of these need a token.
import { createSocket } from 'node:dgram'
import { JellyfinError } from './client'
import { unreachable } from './unreachable'

const CLIENT_AUTH = 'MediaBrowser Client="Jellymeme", Device="Jellymeme", DeviceId="jellymeme-server", Version="1"'
const TIMEOUT_MS = 2_000

export interface FoundServer {
  name: string
  address: string
  version: string | null
}

const trimUrl = (url: string) => url.replace(/\/+$/, '')

async function jellyfin<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(trimUrl(baseUrl) + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: CLIENT_AUTH, ...init?.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS * 3),
      cache: 'no-store',
    })
  } catch {
    throw new JellyfinError(unreachable(baseUrl))
  }
  if (!res.ok) throw new JellyfinError(`Jellyfin answered ${res.status}`, res.status)
  const text = await res.text()
  return (text ? JSON.parse(text) : null) as T
}

/** The server's name and version, or null when nothing Jellyfin answers at that address. */
export async function publicInfo(baseUrl: string): Promise<FoundServer | null> {
  try {
    const info = await jellyfin<{ ServerName: string; Version: string }>(baseUrl, '/System/Info/Public', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return { name: info.ServerName, address: trimUrl(baseUrl), version: info.Version }
  } catch {
    return null
  }
}

/** Jellyfin's UDP discovery: broadcast "who is JellyfinServer?" on port 7359 and collect the answers. */
function broadcastDiscovery(): Promise<string[]> {
  return new Promise((resolve) => {
    const addresses = new Set<string>()
    const socket = createSocket('udp4')
    const done = () => {
      socket.close()
      resolve([...addresses])
    }
    socket.on('error', done)
    socket.on('message', (message) => {
      try {
        const reply = JSON.parse(message.toString()) as { Address?: string }
        if (reply.Address) addresses.add(trimUrl(reply.Address))
      } catch {}
    })
    socket.bind(() => {
      socket.setBroadcast(true)
      socket.send('who is JellyfinServer?', 7359, '255.255.255.255')
      setTimeout(done, TIMEOUT_MS)
    })
  })
}

/**
 * Inside Docker's default network the broadcast never reaches the LAN, so also try where Jellyfin usually
 * is from a container: a service named jellyfin in the same compose file, and the Docker host itself.
 */
const LIKELY_ADDRESSES = ['http://jellyfin:8096', 'http://host.docker.internal:8096', 'http://localhost:8096']

export async function discoverServers(): Promise<FoundServer[]> {
  const addresses = [...new Set([...(await broadcastDiscovery()), ...LIKELY_ADDRESSES])]
  const found = (await Promise.all(addresses.map(publicInfo))).filter((s): s is FoundServer => s !== null)
  // One server can answer on several addresses; keep the first of each name and version.
  const seen = new Set<string>()
  return found.filter((s) => {
    const key = `${s.name}|${s.version}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export interface PublicUser {
  id: string
  name: string
  hasAvatar: boolean
}

/** The users a server shows on its own login screen. */
export async function publicUsers(baseUrl: string): Promise<PublicUser[]> {
  const users = await jellyfin<{ Id: string; Name: string; PrimaryImageTag?: string }[]>(baseUrl, '/Users/Public')
  return (users ?? []).map((u) => ({ id: u.Id, name: u.Name, hasAvatar: Boolean(u.PrimaryImageTag) }))
}

export async function avatar(baseUrl: string, userId: string): Promise<Response> {
  const res = await fetch(`${trimUrl(baseUrl)}/Users/${encodeURIComponent(userId)}/Images/Primary?maxWidth=160`, {
    signal: AbortSignal.timeout(TIMEOUT_MS * 3),
  })
  return new Response(res.body, {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') ?? 'image/jpeg', 'Cache-Control': 'private, max-age=3600' },
  })
}

export async function quickConnectEnabled(baseUrl: string): Promise<boolean> {
  return jellyfin<boolean>(baseUrl, '/QuickConnect/Enabled').catch(() => false)
}

export async function startQuickConnect(baseUrl: string): Promise<{ code: string; secret: string }> {
  const r = await jellyfin<{ Code: string; Secret: string }>(baseUrl, '/QuickConnect/Initiate', { method: 'POST' })
  return { code: r.Code, secret: r.Secret }
}

/** The signed-in user's token once someone approved the code, or null while still waiting. */
export async function finishQuickConnect(
  baseUrl: string,
  secret: string,
): Promise<{ token: string; userName: string } | null> {
  const state = await jellyfin<{ Authenticated: boolean }>(
    baseUrl,
    `/QuickConnect/Connect?secret=${encodeURIComponent(secret)}`,
  )
  if (!state.Authenticated) return null
  const r = await jellyfin<{ AccessToken: string; User: { Name: string } }>(
    baseUrl,
    '/Users/AuthenticateWithQuickConnect',
    { method: 'POST', body: JSON.stringify({ Secret: secret }) },
  )
  return { token: r.AccessToken, userName: r.User.Name }
}
