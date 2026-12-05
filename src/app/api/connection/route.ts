import { JellyfinClient, signInToJellyfin } from '@/lib/jellyfin/client'
import {
  clearJellyfinConnection,
  getConnectionInfo,
  saveJellyfinConnection,
} from '@/lib/jellyfin/server'
import { fail, handler, json } from '@/lib/api'
import { publicInfo } from '@/lib/jellyfin/signin'

export const runtime = 'nodejs'

/** The connection, with the server's name and version when Jellyfin answers. */
export const GET = handler(async () => {
  const info = getConnectionInfo()
  const server = info.connected ? await publicInfo(info.baseUrl) : null
  return json({ ...info, serverName: server?.name ?? null, version: server?.version ?? null })
})

export const POST = handler(async (request: Request) => {
  const { baseUrl, username, password, apiKey } = (await request.json()) as {
    baseUrl?: string
    username?: string
    password?: string
    /** The older way in, still accepted: an API key from Jellyfin → Dashboard → API Keys. */
    apiKey?: string
  }

  if (!baseUrl?.trim()) return fail('Enter your Jellyfin server URL')
  if (!username?.trim() && !apiKey?.trim()) return fail('Enter your Jellyfin username and password')

  const url = baseUrl.trim()
  if (!/^https?:\/\//i.test(url)) {
    return fail('The server URL must start with http:// or https://')
  }

  const signedIn = username?.trim() ? await signInToJellyfin(url, username.trim(), password ?? '') : null
  const token = signedIn?.token ?? apiKey!.trim()

  // Verify before saving, so a bad key never gets persisted.
  const info = await new JellyfinClient({ baseUrl: url, apiKey: token }).systemInfo()

  saveJellyfinConnection(url, token, signedIn?.userName)
  return json({
    connected: true,
    serverName: info.ServerName,
    version: info.Version,
    userName: signedIn?.userName ?? null,
  })
})

export const DELETE = handler(async () => {
  clearJellyfinConnection()
  return json({ connected: false })
})
