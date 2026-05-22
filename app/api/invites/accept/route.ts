import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const { token, password } = (await request.json()) as {
      token: string
      password: string
    }

    if (!token || !password) {
      return NextResponse.json({ error: 'Token and password are required' }, { status: 400 })
    }

    const supabase = createServiceClient()

    const { data: invite, error: fetchError } = await supabase
      .from('admin_invites')
      .select('*')
      .eq('token', token)
      .is('accepted_at', null)
      .gt('expires_at', new Date().toISOString())
      .single()

    if (fetchError || !invite) {
      return NextResponse.json(
        { error: 'This invitation link is invalid or has expired.' },
        { status: 400 }
      )
    }

    // Guard against race: check if email was already registered
    const { data: existingUser } = await supabase
      .from('user')
      .select('id')
      .eq('email', invite.email)
      .single()

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      )
    }

    // Call the Better Auth HTTP endpoint directly so it has full request context.
    // Origin header is required by Better Auth's CSRF check — without it the
    // request is rejected with "Missing or null Origin".
    const origin = process.env.BETTER_AUTH_URL
      ?? process.env.NEXT_PUBLIC_APP_URL
      ?? request.nextUrl.origin

    const signUpRes = await fetch(`${origin}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': origin,
      },
      body: JSON.stringify({
        name: invite.full_name,
        email: invite.email,
        password,
      }),
    })

    if (!signUpRes.ok) {
      const data = await signUpRes.json().catch(() => ({})) as { message?: string; error?: string }
      const msg = data.message ?? data.error ?? 'Failed to create account'
      return NextResponse.json({ error: msg }, { status: 400 })
    }

    // Set role if not default 'admin', and ensure is_active is true
    if (invite.role !== 'admin') {
      await supabase.from('user').update({ role: invite.role, is_active: true }).eq('email', invite.email)
    }

    await supabase
      .from('admin_invites')
      .update({ accepted_at: new Date().toISOString() })
      .eq('id', invite.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/invites/accept error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
