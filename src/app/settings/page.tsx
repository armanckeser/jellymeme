'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api, del } from '@/lib/client-api'
import { Avatar, SignIn } from '@/components/SignIn'
import { Button, Card, Spinner } from '@/components/ui'

interface Connection {
  baseUrl: string
  connected: boolean
  userName: string | null
  serverName: string | null
  version: string | null
}

export default function SettingsPage() {
  const router = useRouter()
  const [connection, setConnection] = useState<Connection | null>(null)

  const load = useCallback(() => {
    api<Connection>('/api/connection')
      .then(setConnection)
      .catch(() => setConnection({ baseUrl: '', connected: false, userName: null, serverName: null, version: null }))
  }, [])

  useEffect(load, [load])

  // On to the next step: picking shows on a first sign-in, searching when some are already indexed.
  const connected = useCallback(async () => {
    const { titles } = await api<{ titles: unknown[] }>('/api/library').catch(() => ({ titles: [] }))
    router.push(titles.length > 0 ? '/' : '/add')
    router.refresh()
  }, [router])

  async function signOut() {
    await del('/api/connection')
    load()
    router.refresh()
  }

  if (!connection) return <Spinner label="Loading settings…" />
  if (!connection.connected) {
    return (
      <>
        <SignIn onConnected={connected} />
        <div className="text-center">
          <About />
        </div>
      </>
    )
  }

  const who = connection.userName ?? 'API key'
  return (
    <div className="max-w-md space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Jellyfin connection</h1>
        <p className="mt-1 text-sm text-muted">Jellymeme reads your library through this account.</p>
      </div>
      <Card className="p-5">
        <div className="flex items-center gap-3">
          <Avatar name={who} size={40} className="" />
          <div className="min-w-0">
            <p className="font-semibold">{who}</p>
            {connection.serverName && (
              <p className="text-xs text-muted">
                on {connection.serverName}
                {connection.version && ` · Jellyfin ${connection.version}`}
              </p>
            )}
            <p className="truncate text-xs text-muted">{connection.baseUrl}</p>
          </div>
        </div>
        <Button className="mt-4" onClick={signOut}>
          Sign out
        </Button>
      </Card>
      <p className="text-xs text-faint">
        Signing out keeps your shows and montages. Sign in again, or as someone else, any time.
      </p>
      <About />
    </div>
  )
}

/** The version, for bug reports and for knowing whether an update is out. */
function About() {
  return (
    <p className="mt-6 text-xs text-muted">
      Jellymeme {process.env.JELLYMEME_VERSION}
      {' · '}
      <a href="https://github.com/armanckeser/jellymeme/releases" className="underline hover:text-ink">
        What’s new
      </a>
      {' · '}
      <a href="https://github.com/armanckeser/jellymeme/issues/new/choose" className="underline hover:text-ink">
        Report a problem
      </a>
    </p>
  )
}
