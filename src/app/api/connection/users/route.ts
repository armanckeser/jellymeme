import { fail, handler, json } from '@/lib/api'
import { publicUsers, quickConnectEnabled } from '@/lib/jellyfin/signin'

export const runtime = 'nodejs'

/** The users a server lists on its login screen, and whether Quick Connect is on there. */
export const GET = handler(async (request: Request) => {
  const baseUrl = new URL(request.url).searchParams.get('baseUrl')
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) return fail('The server URL must start with http:// or https://')
  const [users, quickConnect] = await Promise.all([publicUsers(baseUrl), quickConnectEnabled(baseUrl)])
  return json({ users, quickConnect })
})
