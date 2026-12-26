const LOOPBACK = /^https?:\/\/(localhost|127\.[\d.]+|\[::1\])(?=[:/]|$)/i

/** Why Jellyfin didn't answer, with what to type when the address can't work from inside a container. */
export function unreachable(baseUrl: string): string {
  if (!LOOPBACK.test(baseUrl)) {
    return `Could not reach Jellyfin at ${baseUrl}. Is the server running and the URL correct?`
  }
  return (
    `Could not reach Jellyfin at ${baseUrl}. In Docker, that address points at the Jellymeme container itself. ` +
    'Type your server’s network IP instead, for example http://<server IP>:8096.'
  )
}
