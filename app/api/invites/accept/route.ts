import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { token, password } = (await request.json()) as {
      token: string
      password: string
    }

    if (!token || !password) {
      return NextResponse.json({ error: 'Token and password are required' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 })
    }

    const db = getDb()

    const { data: invite, error: fetchError } = await db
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
    const { data: existingUser } = await db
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

    // Public sign-up is disabled, so create the account through Better Auth's own adapter.
    // The invite link was sent to this address, which verifies the email.
    const ctx = await auth.$context
    const hash = await ctx.password.hash(password)
    const user = await ctx.internalAdapter.createUser({
      name: invite.full_name,
      email: invite.email,
      emailVerified: true,
      role: invite.role,
      is_active: true,
    })
    await ctx.internalAdapter.linkAccount({
      userId: user.id,
      providerId: 'credential',
      accountId: user.id,
      password: hash,
    })

    await db
      .from('admin_invites')
      .update({ accepted_at: new Date().toISOString() })
      .eq('id', invite.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/invites/accept error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
