'use client'

import { useEffect, useState } from 'react'
import { useStarLine } from '@/components/StarLine'
import { Button, formatBytes } from '@/components/ui'
import type { RenderRecord } from '@/lib/render/render'
import { homeOnly } from '@/lib/reach'
import { copyText, shareFile, toPng } from '@/lib/share'

/** What to do with a finished file. Share and Copy image only show where the browser can do them; Copy link always works. */
export function ExportActions({ render, name }: { render: RenderRecord; name: string }) {
  const url = `/api/render/${render.id}/file`
  const [file, setFile] = useState<Blob | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const star = useStarLine()

  // Fetched ahead of the tap: phones refuse to share when the download comes between the tap and the share sheet.
  useEffect(() => {
    if (!navigator.canShare && !navigator.clipboard) return
    let cancelled = false
    fetch(url)
      .then(async (response) => {
        const blob = await response.blob()
        if (response.ok && !cancelled) setFile(blob)
      })
      .catch(() => {}) // Download still works.
    return () => {
      cancelled = true
    }
  }, [url])

  const shareable =
    file && new File([file], `${name.replace(/[^\p{L}\p{N}]+/gu, '-')}.${render.format}`, { type: file.type })
  const canCopy = file && ['png', 'jpg'].includes(render.format) && typeof ClipboardItem !== 'undefined'

  return (
    <>
      <a href={`${url}?download`} download onClick={star.offer}>
        <Button variant="primary">
          Download the {render.format.toUpperCase()}
        </Button>
      </a>
      {shareable && navigator.canShare?.({ files: [shareable] }) && (
        <Button
          onClick={async () => {
            const shared = await shareFile(shareable)
            setNote(shared === 'failed' ? 'Sharing didn’t work. Download the file instead.' : null)
            if (shared === 'shared') star.offer()
          }}
        >
          Share
        </Button>
      )}
      {canCopy && (
        <Button
          onClick={() =>
            // The promise goes in unresolved, because Safari only allows a copy that starts on the tap.
            navigator.clipboard
              .write([new ClipboardItem({ 'image/png': toPng(file) })])
              .then(() => {
                setNote('Image copied')
                star.offer()
              })
              .catch(() => setNote('Copying didn’t work. Download the file instead.'))
          }
        >
          Copy image
        </Button>
      )}
      <Button
        onClick={async () => {
          await copyText(new URL(`/v1/renders/${render.id}.${render.format}`, location.href).href)
          setNote(homeOnly(location.hostname) ? 'Link copied. The link only opens on your network.' : 'Link copied')
          star.offer()
        }}
      >
        Copy link
      </Button>
      <span className="text-xs text-faint">{render.fileSize ? formatBytes(render.fileSize) : ''}</span>
      {note && (
        <span role="status" className="text-xs text-muted">
          {note}
        </span>
      )}
      {star.line}
    </>
  )
}
