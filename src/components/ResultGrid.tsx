'use client'

import { useEffect, useState } from 'react'
import { useStarLine } from '@/components/StarLine'
import { Button, cx, formatTime } from '@/components/ui'
import { homeOnly } from '@/lib/reach'
import { copyText, shareFile } from '@/lib/share'
import type { SceneMatch } from '@/lib/search/search'

export type GridMatch = SceneMatch & { gifId: string }

const media = (id: string, file: string) => `/v1/media/${id}/${file}`

/** Makes the server start on a GIF, so a pasted link or a tap on Share doesn't wait for the whole render. */
const warmGif = (match: GridMatch) => void fetch(media(match.gifId, 'original.gif')).catch(() => {})

/**
 * Loads the top result's clip by itself, so it plays as soon as it can, then the rest in order, four at a time
 * (the most the server renders at once).
 * MP4s, because one is a tenth of the GIF. True once a clip can play, false if it failed.
 */
function useClips(matches: GridMatch[]): Map<string, boolean> {
  const [clips, setClips] = useState<Map<string, boolean>>(new Map())
  useEffect(() => {
    let cancelled = false
    const load = async (match: GridMatch) => {
      const loaded = await fetch(media(match.gifId, 'original.mp4'))
        .then(async (response) => response.ok && (await response.blob()).size > 0)
        .catch(() => false)
      if (!cancelled) setClips((current) => new Map(current).set(match.gifId, loaded))
    }
    const queue = matches.slice(1)
    const loadRest = async () => {
      for (let match = queue.shift(); match && !cancelled; match = queue.shift()) await load(match)
    }
    void load(matches[0]).then(() => {
      for (let i = 0; i < 4; i++) void loadRest()
    })
    return () => {
      cancelled = true
    }
  }, [matches])
  return clips
}

async function shareGif(match: GridMatch) {
  const blob = await fetch(media(match.gifId, 'original.gif')).then((response) => response.blob())
  return shareFile(new File([blob], `${match.titleName.replace(/[^\w-]+/g, '-')}.gif`, { type: 'image/gif' }))
}

export function ResultGrid({
  matches,
  showTitle,
  onEdit,
  editing,
  picked,
  onTogglePick,
  pickBlocked,
}: {
  matches: GridMatch[]
  showTitle: boolean
  onEdit: (index: number) => void
  editing: number | null
  picked: Set<number>
  onTogglePick: (index: number) => void
  pickBlocked: (index: number) => boolean
}) {
  const clips = useClips(matches)
  const [open, setOpen] = useState<number | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const star = useStarLine()
  // Only rendered after a search, so always in the browser.
  const [onlyHere] = useState(() => typeof location !== 'undefined' && homeOnly(location.hostname))

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(timer)
  }, [toast])

  async function copyLink(match: GridMatch) {
    warmGif(match)
    await copyText(new URL(media(match.gifId, 'original.gif'), location.href).href)
    setToast(onlyHere ? 'Link copied. The link only opens on your network.' : 'Link copied')
    star.offer()
  }

  async function share(match: GridMatch) {
    setToast('Getting the GIF…')
    const shared = await shareGif(match).catch(() => 'failed')
    setToast(null)
    if (shared === 'failed') download(match)
    if (shared === 'shared') star.offer()
  }

  function download(match: GridMatch) {
    const link = document.createElement('a')
    link.href = media(match.gifId, 'original.gif')
    link.download = `${match.titleName}.gif`
    link.click()
    star.offer()
  }

  const reachNote = onlyHere && (
    <p className="text-[11px] leading-tight text-faint">Only opens on your network, so Discord and Slack can&apos;t show the link</p>
  )
  const selected = open === null ? null : matches[open]

  return (
    <>
      <div className="columns-2 gap-2.5 sm:columns-3 lg:columns-4">
        {matches.map((match, index) => {
          const chosen = picked.has(index)
          return (
            <div
              key={match.lineId}
              className={cx(
                'group relative mb-2.5 break-inside-avoid overflow-hidden rounded-card bg-surface',
                chosen && 'outline outline-2 outline-accent',
              )}
            >
              <Moment match={match} clip={clips.get(match.gifId)} />
              <button
                type="button"
                onClick={() => {
                  warmGif(match)
                  setOpen(index)
                }}
                aria-label={`Share or edit: ${match.text}`}
                className="absolute inset-0"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2.5 pb-2 pt-6 text-xs">
                <p
                  className={cx(
                    'truncate text-[11px] text-accent',
                    !showTitle && 'hidden',
                    'opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100',
                  )}
                >
                  {match.titleName} · {formatTime(match.startMs)}
                </p>
                <p className="truncate text-white">{match.text}</p>
              </div>
              {/* Shortcuts for a pointer; a tap opens the sheet instead. */}
              <div className="absolute right-2 top-2 hidden flex-col items-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:hover)]:flex">
                <div className="flex gap-1">
                  <Button size="sm" variant="primary" onClick={() => copyLink(match)}>Copy link</Button>
                  <Button size="sm" onClick={() => download(match)}>Download</Button>
                  <Button size="sm" onClick={() => onEdit(index)} disabled={editing !== null}>
                    {editing === index ? 'Opening…' : 'Edit'}
                  </Button>
                </div>
                {onlyHere && <span className="rounded bg-base/80 px-1.5 py-0.5 text-[10px] text-muted">Link only opens on your network</span>}
              </div>
              <input
                type="checkbox"
                checked={chosen}
                onChange={() => onTogglePick(index)}
                disabled={pickBlocked(index)}
                aria-label={`Add ${match.titleName} at ${formatTime(match.startMs)} to a cut`}
                title={pickBlocked(index) ? `From ${match.titleName}. A cut holds one show.` : 'Add to a cut'}
                className={cx(
                  'absolute left-2 top-2 size-4 accent-accent disabled:opacity-40',
                  !chosen && picked.size === 0 && 'opacity-0 group-hover:opacity-100 focus:opacity-100',
                )}
              />
            </div>
          )
        })}
      </div>

      {!selected && star.line}

      {selected && open !== null && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50" onClick={() => setOpen(null)}>
          <div
            role="dialog"
            aria-label="Share this GIF"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-t-2xl border-t border-line bg-surface px-4 pb-6 pt-3"
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-line" />
            <div>
              <p className="text-xs text-muted">
                {selected.titleName} · {formatTime(selected.startMs)}
              </p>
              <p className="mt-0.5 text-[15px]">{selected.text}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="primary" className="py-3" onClick={() => share(selected)}>Share GIF</Button>
              <Button className="py-3" onClick={() => copyLink(selected)}>Copy link</Button>
              <Button className="py-3" onClick={() => onEdit(open)} disabled={editing !== null}>
                {editing === open ? 'Opening…' : 'Edit'}
              </Button>
            </div>
            {reachNote}
            {star.line}
            <button
              type="button"
              onClick={() => onTogglePick(open)}
              disabled={pickBlocked(open)}
              className="text-xs text-muted underline-offset-2 hover:underline disabled:opacity-40"
            >
              {picked.has(open) ? 'Remove from the cut' : 'Add to a cut with other moments'}
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-base">
          {toast}
        </div>
      )}
    </>
  )
}

/** A result's clip, with its first frame standing in until the clip is ready. */
function Moment({ match, clip }: { match: GridMatch; clip: boolean | undefined }) {
  // The server has no quick picture of HDR video, which leaves the plain box.
  const [picture, setPicture] = useState<'loading' | 'shown' | 'none'>('loading')
  const still = media(match.gifId, 'original.jpg?quick')

  if (clip) {
    return (
      <video
        src={media(match.gifId, 'original.mp4')}
        poster={picture === 'shown' ? still : undefined}
        aria-label={match.text}
        className="block min-h-24 w-full"
        autoPlay
        loop
        muted
        playsInline
      />
    )
  }
  return (
    <div className={cx('relative bg-raised', picture !== 'shown' && 'aspect-video')}>
      {picture !== 'none' && (
        // eslint-disable-next-line @next/next/no-img-element -- next/image is off, see next.config.ts
        <img
          src={still}
          alt=""
          onLoad={() => setPicture('shown')}
          onError={() => setPicture('none')}
          className={cx('block min-h-24 w-full', picture !== 'shown' && 'invisible absolute')}
        />
      )}
      {picture === 'shown' && clip === undefined ? null : (
        <p
          className={cx(
            'absolute inset-0 grid place-items-center text-xs',
            picture === 'shown' ? 'bg-base/70 text-ink' : 'text-muted',
          )}
        >
          {clip === false ? 'This clip didn’t load' : 'Loading…'}
        </p>
      )}
    </div>
  )
}
