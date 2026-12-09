/**
 * True when the page was opened on an address only this network can reach. Discord and Slack fetch a
 * pasted link from their own servers, so a link on such an address shows up in chat as a dead link.
 */
export function homeOnly(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '')
  if (host === 'localhost' || !host.includes('.') || host.includes(':')) return true
  if (/\.(local|lan|home|internal|home\.arpa|ts\.net)$/.test(host)) return true
  const ip = host.match(/^(\d+)\.(\d+)\.\d+\.\d+$/)
  if (!ip) return false
  const [a, b] = [Number(ip[1]), Number(ip[2])]
  return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 100 && b >= 64 && b <= 127)
}
