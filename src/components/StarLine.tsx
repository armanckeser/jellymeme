import { useState } from 'react'

const SEEN = 'jellymeme.starLineSeen'

/**
 * The one time Jellymeme asks for a star. Call `offer` when someone has a clip in hand; the first call in this
 * browser shows the line, and no later one does.
 */
export function useStarLine() {
  const [shown, setShown] = useState(false)

  function offer() {
    try {
      if (localStorage.getItem(SEEN)) return
      localStorage.setItem(SEEN, '1')
    } catch {
      return // Nowhere to remember it, so it would come back every time.
    }
    setShown(true)
  }

  const line = shown && (
    <p className="flex items-center gap-1 text-xs text-muted">
      <span>
        To find Jellymeme again later,{' '}
        <a
          href="https://github.com/armanckeser/jellymeme"
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-ink"
        >
          star the repo on GitHub
        </a>
        .
      </span>
      <button type="button" aria-label="Hide this" onClick={() => setShown(false)} className="size-8 hover:text-ink">
        ✕
      </button>
    </p>
  )

  return { line, offer }
}
