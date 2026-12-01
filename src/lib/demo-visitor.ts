import { cookies } from 'next/headers'
import { VISITOR_COOKIE, demoMode } from './demo'

/** The demo visitor whose cuts to show, '' before the cookie arrives; undefined outside the demo. */
export async function demoVisitor(): Promise<string | undefined> {
  if (!demoMode()) return undefined
  return (await cookies()).get(VISITOR_COOKIE)?.value ?? ''
}
