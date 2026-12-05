import { fail, handler } from '@/lib/api'
import { avatar } from '@/lib/jellyfin/signin'

export const runtime = 'nodejs'

/** A user's Jellyfin picture, proxied because the browser may not reach an address like jellyfin:8096. */
export const GET = handler(async (request: Request) => {
  const params = new URL(request.url).searchParams
  const baseUrl = params.get('baseUrl')
  const id = params.get('id')
  if (!baseUrl || !id || !/^https?:\/\//i.test(baseUrl)) return fail('Missing server or user')
  return avatar(baseUrl, id)
})
