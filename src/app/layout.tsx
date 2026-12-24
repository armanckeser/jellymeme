import type { Metadata } from 'next'
import Link from 'next/link'
import { authPassword } from '@/lib/auth/session'
import { demoMode } from '@/lib/demo'
import './globals.css'

export const metadata: Metadata = {
  title: 'Jellymeme',
  description: 'Type a line from your Jellyfin library and get the GIF.',
  icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const demo = demoMode()
  return (
    <html lang="en">
      <body className="min-h-dvh">
        {demo ? (
          <p className="bg-accent px-5 py-2 text-center text-sm">
            A demo on Blender open movies.{' '}
            <a href="https://github.com/armanckeser/jellymeme#install" className="font-semibold underline">
              Install Jellymeme
            </a>{' '}
            to search your own library.{' '}
            <a href="https://github.com/armanckeser/jellymeme/blob/main/demo/films.tsv" className="underline">
              Film credits
            </a>
          </p>
        ) : null}
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
            <Link href="/" aria-label="Jellymeme" className="flex items-center gap-2.5 text-sm font-semibold">
              <span className="grid size-6 place-items-center rounded bg-accent text-base" aria-hidden>
                <svg viewBox="0 0 16 16" className="size-4" fill="currentColor">
                  <path d="M3 3h10a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3 2.5v5l4-2.5-4-2.5Z" />
                </svg>
              </span>
              <span className="hidden sm:inline">Jellymeme</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link
                href="/"
                className="whitespace-nowrap rounded-lg px-2 py-1.5 text-muted transition-colors hover:bg-raised hover:text-ink sm:px-2.5"
              >
                Your shows
              </Link>
              {demo ? null : (
                <>
                  <Link
                    href="/add"
                    className="whitespace-nowrap rounded-lg px-2 py-1.5 text-muted transition-colors hover:bg-raised hover:text-ink sm:px-2.5"
                  >
                    Add shows
                  </Link>
                  <Link
                    href="/settings"
                    className="whitespace-nowrap rounded-lg px-2 py-1.5 text-muted transition-colors hover:bg-raised hover:text-ink sm:px-2.5"
                  >
                    Settings
                  </Link>
                </>
              )}
              {authPassword() ? (
                <form method="post" action="/api/auth/logout">
                  <button
                    type="submit"
                    className="whitespace-nowrap rounded-lg px-2 py-1.5 text-muted transition-colors hover:bg-raised hover:text-ink sm:px-2.5"
                  >
                    Sign out
                  </button>
                </form>
              ) : null}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
      </body>
    </html>
  )
}
