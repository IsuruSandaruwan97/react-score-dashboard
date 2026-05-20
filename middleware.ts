import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const response = NextResponse.next({
    request: { headers: request.headers },
  })

  // Add pathname header for layout to use
  response.headers.set('x-pathname', pathname)

  if (!pathname.startsWith('/dashboard')) {
    return response
  }

  // Check Better Auth session cookie
  const sessionToken =
    request.cookies.get('better-auth.session_token')?.value ??
    request.cookies.get('__Secure-better-auth.session_token')?.value

  if (!sessionToken) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Create a Supabase client with anon key to check admin status
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  let userId: string | null = null
  try {
    // Verify session with Better Auth
    const verifyRes = await fetch(
      new URL('/api/auth/get-session', request.url).toString(),
      {
        headers: { cookie: request.headers.get('cookie') ?? '' },
        cache: 'no-store',
      }
    )
    if (verifyRes.ok) {
      const session = await verifyRes.json()
      userId = session?.user?.id ?? null
    }
  } catch {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (!userId) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Check admin status in Supabase using service role (via API route to avoid edge runtime issues)
  // We'll do a direct fetch to Supabase REST API
  const adminRes = await fetch(
    `${supabaseUrl}/rest/v1/user?id=eq.${encodeURIComponent(userId)}&select=id,is_active,role&limit=1`,
    {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    }
  )

  if (!adminRes.ok) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const admins = await adminRes.json()
  const admin = admins?.[0]

  if (!admin) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (!admin.is_active) {
    const res = NextResponse.redirect(new URL('/login?disabled=1', request.url))
    res.cookies.delete('better-auth.session_token')
    res.cookies.delete('__Secure-better-auth.session_token')
    return res
  }

  // Update last_active_at (fire-and-forget, don't wait)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
  fetch(
    `${supabaseUrl}/rest/v1/user?id=eq.${encodeURIComponent(admin.id)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ last_active_at: new Date().toISOString() }),
    }
  ).catch(() => {})

  // Super admin only route guards
  const superAdminOnlyPaths = ['/dashboard/admins']
  const isCreateEvent = pathname.startsWith('/dashboard/events/create')
  const isEditEvent = /^\/dashboard\/events\/[^/]+\/edit/.test(pathname)

  if (
    (superAdminOnlyPaths.some(p => pathname.startsWith(p)) || isCreateEvent || isEditEvent) &&
    admin.role !== 'super_admin'
  ) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return response
}

export const config = {
  matcher: ['/dashboard/:path*'],
}
