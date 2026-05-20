import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction } from '@/lib/audit'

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
    ] = await Promise.all([
      listQuery,
      supabase.from('user').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('user').select('*', { count: 'exact', head: true }).eq('is_active', false),
      supabase.from('user').select('*').order('last_active_at', { ascending: false }).limit(5),
    ])

    const queryError = listError ?? activeError ?? disabledError ?? recentError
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

    const { fullName, email, password } = (await request.json()) as {
      fullName: string
      email: string
      password: string
    }

    const signUpRes = await auth.api.signUpEmail({
      body: {
        name: fullName,
        email,
        password,
        role: 'admin',
        is_active: true,
      },
    })

    if ('error' in signUpRes && signUpRes.error) {
      const errorMessage =
        (signUpRes.error as { message?: string }).message ?? 'Failed to create user'
      return NextResponse.json(
        { error: errorMessage },
        { status: 400 }
      )
    }

    let userId: string | undefined
    if ('data' in signUpRes) {
      const data = signUpRes.data as { user?: { id?: string }; id?: string } | null
      userId = data?.user?.id ?? data?.id
    }

    if (!userId) {
      const { data: newUser } = await supabase
        .from('user')
        .select('id')
        .eq('email', email)
        .single()
      userId = newUser?.id
    }

    if (!userId) {
      return NextResponse.json({ error: 'Failed to get user ID' }, { status: 500 })
    }

    const ip =
      request.headers.get('x-forwarded-for') ??
      request.headers.get('x-real-ip') ??
      'unknown'

    await logAction({
      supabase,
      admin: currentAdmin,
      action: 'CREATE',
      targetType: 'admin',
      targetId: userId,
      details: `Created admin account for ${fullName} (${email})`,
      ipAddress: ip,
    })

    return NextResponse.json({ ok: true, id: userId })
  } catch (err) {
    console.error('POST /api/admins error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
