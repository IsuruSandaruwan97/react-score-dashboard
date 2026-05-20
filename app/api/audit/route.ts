import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction } from '@/lib/audit'
import type { AuditAction } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user')
      .select('id, name, role')
      .eq('id', session.user.id)
      .single()

    if (!admin) {
      return NextResponse.json({ error: 'Admin not found' }, { status: 404 })
    }

    const body = await request.json()
    const { action, targetType, targetId, details } = body as {
      action: AuditAction
      targetType?: string
      targetId?: string
      details: string
    }

    const ip =
      request.headers.get('x-forwarded-for') ??
      request.headers.get('x-real-ip') ??
      'unknown'

    await logAction({
      supabase,
      admin,
      action,
      targetType,
      targetId,
      details,
      ipAddress: ip,
    })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
