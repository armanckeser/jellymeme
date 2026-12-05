import { handler, json } from '@/lib/api'
import { discoverServers } from '@/lib/jellyfin/signin'

export const runtime = 'nodejs'

/** Jellyfin servers on the network, the way Jellyfin's own apps find them. */
export const GET = handler(async () => json({ servers: await discoverServers() }))
