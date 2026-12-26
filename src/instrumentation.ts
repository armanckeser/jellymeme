/**
 * Runs once when the server starts.
 *
 * Loads the search model now, so the first search after a restart does not wait
 * for it. Not awaited: Next holds every request until `register` returns, and on
 * a new install this downloads the model.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { warmUpEmbedder } = await import('@/lib/search/embed')
  warmUpEmbedder().catch((error: Error) => {
    console.warn(`Could not load the search model yet, will retry on the first search: ${error.message}`)
  })
}
