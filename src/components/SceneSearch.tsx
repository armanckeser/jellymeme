'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api, post } from '@/lib/client-api'
import { Banner, Button, Input, cx } from '@/components/ui'
import { ResultGrid, type GridMatch } from '@/components/ResultGrid'
import { alternatesForTitle, type Montage } from '@/lib/montage/types'

/**
 * The search entry point.
 *
 * Type a line and get a grid of GIFs, like a GIF search: copy, download
 * or share one straight from the grid, or Edit it, which creates a one-clip cut so
 * the editor, captioning and export paths are shared with the paste flow.
 *
 * One query is not always one scene, though. A line a show keeps coming back to
 * — "never seen it" — is a whole cut on its own, and the way to that used to be
 * pasting the same sentence several times and hoping the matcher handed back
 * different moments. So results can also be ticked: take as many as you want and
 * they become the clips of one cut, in the order they are listed.
 *
 * The candidates deliberately no longer show a match percentage. It was a cosine
 * distance dressed up as a confidence score, and the only question a reader has
 * is "is this the scene I meant" — which the dialogue answers and a number
 * cannot.
 *
 * With no `titleId` it searches the whole library, which is how it is used where
 * no show has been picked yet.
 */
type Scope = 'title' | 'everything'

export function SceneSearch({ titleId, disabled }: { titleId?: string; disabled: boolean }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState<GridMatch[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [creating, setCreating] = useState<number | 'cut' | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Indexes into `matches`. Held as a set so ticking is order-free, and read back
  // in result order so the cut runs top to bottom as the screen reads, however
  // you got there.
  const [picked, setPicked] = useState<Set<number>>(new Set())
  // Narrowing to the show you are on is both sharper and what you usually want;
  // widening is a deliberate act, for the line that came without a title.
  const [scope, setScope] = useState<Scope>('title')

  const [examples, setExamples] = useState<string[]>([])

  const searchingEverything = !titleId || scope === 'everything'

  useEffect(() => {
    if (disabled) return
    api<{ lines: string[] }>(`/api/scenes${titleId ? `?titleId=${titleId}` : ''}`)
      .then(({ lines }) => setExamples(lines))
      .catch(() => {}) // The box works without them.
  }, [titleId, disabled])

  // The show the ticked scenes belong to, since a cut holds exactly one. Null
  // until the first tick, which is what makes the first pick the one that decides.
  const pickedTitleId = matches
    ? (matches[[...picked].sort((a, b) => a - b)[0] ?? -1]?.titleId ?? null)
    : null

  async function search(query: string) {
    setSearching(true)
    setError(null)
    // Indexes into a result list mean nothing once the list changes underneath
    // them, and silently carrying ticks from the last query into this one would
    // put scenes nobody chose into the cut.
    setPicked(new Set())
    try {
      const data = await post<{ matches: GridMatch[] }>('/api/scenes', {
        titleId: searchingEverything ? undefined : titleId,
        query,
        limit: 8,
      })
      setMatches(data.matches)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSearching(false)
    }
  }

  function togglePick(index: number) {
    setPicked((current) => {
      const next = new Set(current)
      if (!next.delete(index)) next.add(index)
      return next
    })
  }

  /**
   * Builds a cut out of the given results, one clip each.
   *
   * The same call whether it is the one scene a row's own button names or every
   * scene that has been ticked — a single clip is not a different kind of cut,
   * it is a cut with one clip in it.
   */
  async function makeCut(indexes: number[], pending: number | 'cut') {
    if (!matches || indexes.length === 0) return
    setCreating(pending)
    setError(null)
    try {
      // A cut holds one show, so only the candidates from the chosen scenes' own
      // show travel with it — otherwise "Not this one" would swap in a clip from
      // somewhere else entirely.
      const scoped = alternatesForTitle(matches, indexes)
      if (!scoped) throw new Error('That scene is no longer available')

      const { montage } = await post<{ montage: Montage }>('/api/montage', {
        titleId: scoped.titleId,
        matches: scoped.alternates,
        matchIndexes: scoped.alternateIndexes,
        description: query,
      })
      router.push(`/montage/${montage.id}`)
    } catch (e) {
      setError((e as Error).message)
      setCreating(null)
    }
  }

  return (
    <div className="space-y-3">
      {/* Above the box, because it qualifies what you are about to type. */}
      {titleId && (
        <div
          className="flex w-fit rounded-lg bg-raised p-0.5"
          role="group"
          aria-label="Where to search"
        >
          {(
            [
              ['title', 'In this show'],
              ['everything', 'All shows'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setScope(value)}
              aria-pressed={scope === value}
              className={cx(
                'rounded-md px-2.5 py-1 text-xs transition-colors',
                scope === value ? 'bg-accent font-medium text-base' : 'text-muted hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          void search(query)
        }}
        className="flex gap-2"
      >
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a line you remember"
          aria-label="A line you remember"
          disabled={disabled}
        />
        <Button type="submit" variant="primary" disabled={searching || disabled || !query.trim()}>
          {searching ? 'Looking…' : 'Find it'}
        </Button>
      </form>

      {error && <Banner>{error}</Banner>}

      {matches?.length === 0 && (
        <p className="py-6 text-center text-sm text-faint">
          {searchingEverything
            ? 'No match. Try a few words someone says out loud.'
            : 'No match in this show. Try All shows.'}
        </p>
      )}

      {!matches?.length && examples.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Lines from your library:</span>
          {examples.map((line) => (
            <button
              key={line}
              type="button"
              disabled={searching}
              onClick={() => {
                setQuery(line)
                void search(line)
              }}
              className="min-h-11 rounded-full border border-line px-3 text-left sm:min-h-9 text-muted transition-colors hover:border-accent hover:text-ink"
            >
              {line}
            </button>
          ))}
        </div>
      )}

      {matches && matches.length > 0 && (
        <ResultGrid
          matches={matches}
          showTitle={searchingEverything}
          onEdit={(index) => makeCut([index], index)}
          editing={typeof creating === 'number' ? creating : null}
          picked={picked}
          onTogglePick={togglePick}
          pickBlocked={(index) =>
            creating !== null || (pickedTitleId !== null && matches[index].titleId !== pickedTitleId)
          }
        />
      )}

      {/*
       * Only once something is ticked. An empty bar sitting under every search
       * would be one more thing to read on the way to the common answer, which
       * is still a single scene.
       */}
      {picked.size > 0 && (
        <div className="sticky bottom-3 flex items-center gap-3 rounded-card border border-accent/40 bg-surface px-3.5 py-2.5 shadow-lg">
          <p className="min-w-0 flex-1 text-sm text-muted">
            {picked.size} {picked.size === 1 ? 'scene' : 'scenes'} picked
          </p>
          <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())} disabled={creating !== null}>
            Clear
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => makeCut([...picked].sort((a, b) => a - b), 'cut')}
            disabled={creating !== null}
          >
            {creating === 'cut' ? 'Building…' : 'Make cut'}
          </Button>
        </div>
      )}
    </div>
  )
}
