import { fail, handler, json } from '@/lib/api'
import { finishQuickConnect, startQuickConnect } from '@/lib/jellyfin/signin'
import { saveJellyfinConnection } from '@/lib/jellyfin/server'

export const runtime = 'nodejs'

/**
 * Quick Connect, Jellyfin's code sign-in. Without `secret` this asks the server for a code to show; with
 * it, this checks whether someone approved the code yet and saves the connection once they have.
 */
export const POST = handler(async (request: Request) => {
  const { baseUrl, secret } = (await request.json()) as { baseUrl?: string; secret?: string }
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) return fail('The server URL must start with http:// or https://')
  if (!secret) return json(await startQuickConnect(baseUrl))

  const signedIn = await finishQuickConnect(baseUrl, secret)
  if (!signedIn) return json({ connected: false })
  saveJellyfinConnection(baseUrl, signedIn.token, signedIn.userName)
  return json({ connected: true, userName: signedIn.userName })
})
