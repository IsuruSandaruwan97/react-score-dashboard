import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction, getIpFromRequest } from '@/lib/audit'
import { sendInviteEmail } from '@/lib/email'

export async function GET(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const { data: currentAdmin } = await supabase
      .from('user')
      .select('id, name, role')
      .eq('id', session.user.id)
      .single()

    if (!currentAdmin || currentAdmin.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const page = Math.max(Number(request.nextUrl.searchParams.get('page') ?? '1') || 1, 1)
    const pageSize = Math.max(Number(request.nextUrl.searchParams.get('pageSize') ?? '20') || 20, 1)
    const search = (request.nextUrl.searchParams.get('search') ?? '').trim()
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let listQuery = supabase
      .from('user')
      .select('*', { count: 'exact' })
      .order('createdAt', { ascending: false })
      .range(from, to)

    if (search) {
      listQuery = listQuery.or(`name.ilike.%${search}%,email.ilike.%${search}%`)
    }

    const [
      { data: admins, count: total, error: listError },
      { count: activeCount, error: activeError },
      { count: disabledCount, error: disabledError },
      { data: recentlyActive, error: recentError },
      { data: pendingInvites, error: inviteError },
    ] = await Promise.all([
      listQuery,
      supabase.from('user').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('user').select('*', { count: 'exact', head: true }).eq('is_active', false),
      supabase.from('user').select('*').order('last_active_at', { ascending: false }).limit(5),
      supabase
        .from('admin_invites')
        .select('*')
        .is('accepted_at', null)
        .order('created_at', { ascending: false }),
    ])

    const queryError = listError ?? activeError ?? disabledError ?? recentError ?? inviteError
    if (queryError) {
      const message = queryError instanceof Error
        ? queryError.message
        : ((queryError as { message?: string }).message ?? 'Failed to load admins')
      throw new Error(message)
    }

    return NextResponse.json({
      admins: admins ?? [],
      total: total ?? 0,
      activeCount: activeCount ?? 0,
      disabledCount: disabledCount ?? 0,
      recentlyActive: recentlyActive ?? [],
      pendingInvites: pendingInvites ?? [],
    })
  } catch (err) {
    console.error('GET /api/admins error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const { data: currentAdmin } = await supabase
      .from('user')
      .select('id, name, role')
      .eq('id', session.user.id)
      .single()

    if (!currentAdmin || currentAdmin.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { fullName, email, role = 'admin' } = (await request.json()) as {
      fullName: string
      email: string
      role?: string
    }

    if (!fullName?.trim() || !email?.trim()) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 })
    }
    if (!['admin', 'super_admin'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    // Check if email is already registered
    const { data: existingUser } = await supabase
      .from('user')
      .select('id')
      .eq('email', email.trim().toLowerCase())
      .single()

    if (existingUser) {
      return NextResponse.json({ error: 'This email is already registered.' }, { status: 409 })
    }

    // Delete any prior invites for this email (expired or pending) and create a fresh one
    await supabase.from('admin_invites').delete().eq('email', email.trim().toLowerCase())

    const { data: invite, error: insertError } = await supabase
      .from('admin_invites')
      .insert({
        email: email.trim().toLowerCase(),
        full_name: fullName.trim(),
        role,
        invited_by: currentAdmin.id,
        invited_by_name: currentAdmin.name,
      })
      .select('token')
      .single()

    if (insertError || !invite) {
      throw new Error(insertError?.message ?? 'Failed to create invite')
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const joinUrl = `${appUrl}/join?token=${invite.token}`

    const { data: siteConfigRow } = await supabase
      .from('site_config')
      .select('site_name')
      .limit(1)
      .single()
    const siteName = siteConfigRow?.site_name ?? 'BLOCKBOARD'

    await sendInviteEmail({
      to: email.trim(),
      fullName: fullName.trim(),
      invitedByName: currentAdmin.name,
      siteName,
      joinUrl,
    })

    await logAction({
      supabase,
      admin: currentAdmin,
      action: 'CREATE',
      targetType: 'invite',
      details: `Sent admin invitation to ${fullName.trim()} (${email.trim()}) as ${role}`,
      ipAddress: getIpFromRequest(request),
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('POST /api/admins error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
