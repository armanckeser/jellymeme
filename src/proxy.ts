import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, authPassword, isValidSession } from '@/lib/auth/session'
import { VISITOR_COOKIE, blockedInDemo, demoMode } from '@/lib/demo'

// With AUTH_PASSWORD set, everything but the sign-in page, its API and the health check needs the session
// cookie. Pages redirect to /login; API calls get 401. See src/lib/auth/session.ts.
// /v1/ is the Giphy-compatible API: api_key for search, signed ids for media (src/lib/giphy).
const OPEN = ['/login', '/api/auth/', '/api/health', '/v1/']

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (demoMode() && blockedInDemo(request.method, pathname)) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Not available in the demo.' }, { status: 403 })
    }
    return NextResponse.redirect(new URL('/', request.url))
  }

  const password = authPassword()
  if (!password) return withVisitor(request, NextResponse.next())

  if (OPEN.some((path) => pathname === path || pathname.startsWith(path))) return NextResponse.next()
  if (await isValidSession(request.cookies.get(SESSION_COOKIE)?.value, password)) {
    return withVisitor(request, NextResponse.next())
  }

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  }
  const login = new URL('/login', request.url)
  if (pathname !== '/') login.searchParams.set('next', pathname + search)
  return NextResponse.redirect(login)
}

function withVisitor(request: NextRequest, response: NextResponse): NextResponse {
  if (demoMode() && !request.cookies.get(VISITOR_COOKIE)) {
    response.cookies.set(VISITOR_COOKIE, crypto.randomUUID(), {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
    })
  }
  return response
}

export const config = {
  // Next's own files and the static ones in public/ never need a session.
  matcher: ['/((?!_next/|favicon|icon|apple-touch-icon|manifest|robots).*)'],
}
