import { NextRequest, NextResponse } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const protectedPrefixes = ['/dashboard', '/events', '/players', '/admins', '/audit-log', '/settings', '/profile']
  const isProtectedPath = protectedPrefixes.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`))

  const response = NextResponse.next({
    request: { headers: request.headers },
  })

  // Add pathname header for layout to use
  response.headers.set('x-pathname', pathname)

  if (!isProtectedPath) {
    return response
  }

  // Fast path for navigation: only check cookie presence here.
  // Session validation and role/admin checks run in server components.
  const sessionToken =
    request.cookies.get('better-auth.session_token')?.value ??
    request.cookies.get('__Secure-better-auth.session_token')?.value

  if (!sessionToken) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return response
}

export const config = {
  matcher: ['/dashboard/:path*', '/events/:path*', '/players/:path*', '/admins/:path*', '/audit-log/:path*', '/settings/:path*', '/profile/:path*'],
}
