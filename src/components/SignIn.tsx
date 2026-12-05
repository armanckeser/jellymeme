'use client'

import { useEffect, useState } from 'react'
import { api, post } from '@/lib/client-api'
import { Banner, Button, Input, Spinner, cx } from '@/components/ui'

interface Server {
  name: string
  address: string
  version: string | null
}

interface User {
  id: string
  name: string
  hasAvatar: boolean
}

type Step =
  | { kind: 'servers' }
  | { kind: 'users'; server: Server; users: User[]; quickConnect: boolean }
  | { kind: 'password'; server: Server; user: User | null; quickConnect: boolean }
  | { kind: 'quick'; server: Server; code: string; secret: string }

const tileClass = 'w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-left transition-colors hover:border-accent'
const hue = (name: string) => [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 360

export function Avatar({ name, src, size, className = 'mx-auto' }: { name: string; src?: string; size: number; className?: string }) {
  const style = { width: size, height: size, background: `oklch(0.55 0.12 ${hue(name)})` }
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- proxied Jellyfin picture, not a static asset
    <img src={src} alt="" style={style} className={cx(className, 'rounded-xl object-cover')} />
  ) : (
    <div style={{ ...style, fontSize: size / 3 }} className={cx(className, 'grid shrink-0 place-items-center rounded-xl font-bold')}>
      {name.slice(0, 1).toUpperCase()}
    </div>
  )
}

const avatarSrc = (server: Server, user: User) =>
  user.hasAvatar ? `/api/connection/avatar?baseUrl=${encodeURIComponent(server.address)}&id=${user.id}` : undefined

/** Jellyfin's own sign-in steps: pick a server, pick who you are, then a password or Quick Connect. */
export function SignIn({ onConnected }: { onConnected: () => void }) {
  const [step, setStep] = useState<Step>({ kind: 'servers' })
  const [found, setFound] = useState<Server[] | null>(null)
  const [address, setAddress] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api<{ servers: Server[] }>('/api/connection/discover')
      .then((r) => setFound(r.servers))
      .catch(() => setFound([]))
  }, [])

  async function pickServer(server: Server) {
    setBusy(true)
    setError(null)
    try {
      const r = await api<{ users: User[]; quickConnect: boolean }>(
        `/api/connection/users?baseUrl=${encodeURIComponent(server.address)}`,
      )
      setStep(
        r.users.length
          ? { kind: 'users', server, users: r.users, quickConnect: r.quickConnect }
          : { kind: 'password', server, user: null, quickConnect: r.quickConnect },
      )
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function signIn(event: React.FormEvent, server: Server, user: User | null) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await post('/api/connection', { baseUrl: server.address, username: user?.name ?? username, password })
      onConnected()
    } catch (e) {
      setError((e as Error).message)
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  async function quickConnect(server: Server) {
    setError(null)
    try {
      const r = await post<{ code: string; secret: string }>('/api/connection/quick-connect', { baseUrl: server.address })
      setStep({ kind: 'quick', server, ...r })
    } catch (e) {
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    if (step.kind !== 'quick') return
    const timer = setInterval(async () => {
      const r = await post<{ connected: boolean }>('/api/connection/quick-connect', {
        baseUrl: step.server.address,
        secret: step.secret,
      }).catch(() => ({ connected: false }))
      if (r.connected) onConnected()
    }, 2000)
    return () => clearInterval(timer)
  }, [step, onConnected])

  const toServers = () => setStep({ kind: 'servers' })
  const top = (server: Server, back: string, onBack: () => void) => (
    <div className="mb-5 flex items-center justify-between text-xs text-muted">
      <span>{server.name}</span>
      <button type="button" className="underline hover:text-ink" onClick={() => { setError(null); onBack() }}>
        {back}
      </button>
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-sm py-6">
      <div className="mb-1 flex items-center justify-center gap-2 font-semibold">
        <span className="grid size-6 place-items-center rounded bg-accent text-xs">▶</span>Jellymeme
      </div>
      <p className="mb-6 text-center text-sm text-muted">Connect to your Jellyfin server</p>

      {error && <div className="mb-4"><Banner tone="error">{error}</Banner></div>}

      {step.kind === 'servers' && (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider text-faint">Found on your network</p>
          {found === null && <Spinner label="Looking for Jellyfin servers…" />}
          {found?.map((server) => (
            <button key={server.address} type="button" className={tileClass} disabled={busy} onClick={() => pickServer(server)}>
              <span className="block font-semibold">{server.name}</span>
              <span className="block text-xs text-muted">
                {server.address.replace(/^https?:\/\//, '')}
                {server.version && ` · Jellyfin ${server.version}`}
              </span>
            </button>
          ))}
          {found?.length === 0 && <p className="text-sm text-muted">No servers answered.</p>}
          <form
            className="space-y-2 pt-3"
            onSubmit={(e) => {
              e.preventDefault()
              const url = address.trim().replace(/\/+$/, '')
              pickServer({ name: url.replace(/^https?:\/\//, ''), address: url, version: null })
            }}
          >
            <p className="text-xs uppercase tracking-wider text-faint">Or enter the address</p>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="http://jellyfin.local:8096" spellCheck={false} autoComplete="url" />
            <Button type="submit" className="w-full" disabled={busy || !/^https?:\/\/./i.test(address.trim())}>
              {busy ? 'Connecting…' : 'Connect'}
            </Button>
          </form>
          {found?.length === 0 && (
            <p className="pt-2 text-xs leading-relaxed text-faint">
              Running Jellymeme in Docker? The default network can&apos;t hear the broadcast Jellyfin servers answer.
              Enter the address, or run the container with <code>network_mode: host</code>.
            </p>
          )}
        </div>
      )}

      {step.kind === 'users' && (
        <div>
          {top(step.server, 'Change server', toServers)}
          <p className="mb-4 text-center text-sm text-muted">Who&apos;s signing in?</p>
          <div className="grid grid-cols-3 gap-3">
            {step.users.map((user) => (
              <button key={user.id} type="button" className="text-center" onClick={() => setStep({ kind: 'password', server: step.server, user, quickConnect: step.quickConnect })}>
                <Avatar name={user.name} src={avatarSrc(step.server, user)} size={72} />
                <span className="mt-1.5 block truncate text-sm">{user.name}</span>
              </button>
            ))}
          </div>
          <div className="mt-6 space-y-2">
            <Button className="w-full" onClick={() => setStep({ kind: 'password', server: step.server, user: null, quickConnect: step.quickConnect })}>
              Another user
            </Button>
            {step.quickConnect && <Button className="w-full" onClick={() => quickConnect(step.server)}>Use Quick Connect</Button>}
          </div>
        </div>
      )}

      {step.kind === 'password' && (
        <form onSubmit={(e) => signIn(e, step.server, step.user)}>
          {top(step.server, step.user ? 'Change user' : 'Change server', step.user ? () => pickServer(step.server) : toServers)}
          {step.user ? (
            <div className="mb-4 text-center">
              <Avatar name={step.user.name} src={avatarSrc(step.server, step.user)} size={96} />
              <p className="mt-2 font-semibold">{step.user.name}</p>
            </div>
          ) : (
            <Input className="mb-2" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" autoComplete="username" autoFocus />
          )}
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" autoFocus={Boolean(step.user)} />
          <Button type="submit" variant="primary" className="mt-3 w-full" disabled={busy || (!step.user && !username.trim())}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
          {step.quickConnect && (
            <Button type="button" className="mt-2 w-full" onClick={() => quickConnect(step.server)}>
              Use Quick Connect instead
            </Button>
          )}
          <p className={cx('mt-3 text-xs leading-relaxed text-faint')}>
            You&apos;ll see the same libraries you see in Jellyfin. Your password goes to your Jellyfin server once and
            isn&apos;t stored.
          </p>
        </form>
      )}

      {step.kind === 'quick' && (
        <div>
          {top(step.server, 'Back', () => pickServer(step.server))}
          <p className="text-center text-sm text-muted">Enter this code on a device where you&apos;re already signed in to Jellyfin</p>
          <p className="my-4 rounded-xl border border-line bg-surface py-5 text-center font-mono text-4xl font-semibold tracking-[0.14em]">
            {step.code}
          </p>
          <p className="text-xs text-faint">In Jellyfin: your profile → Quick Connect → enter the code → Authorize.</p>
          <p className="mt-4 text-center text-sm text-muted">Waiting for approval…</p>
        </div>
      )}
    </div>
  )
}
