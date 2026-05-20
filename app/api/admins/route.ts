import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction } from '@/lib/audit'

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

    const { fullName, email, password } = await request.json() as {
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

    if (signUpRes.error) {
      return NextResponse.json(
        { error: signUpRes.error.message ?? 'Failed to create user' },
        { status: 400 }
      )
    }

    const userId = signUpRes.data?.user?.id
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
