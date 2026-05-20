import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction, getIpFromRequest } from '@/lib/audit'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetId } = await params
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id, name, role').eq('id', session.user.id).single()
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await request.json() as {
      is_active?: boolean
      name?: string
      targetName: string
    }

    const updates: Record<string, unknown> = {}
    if (body.name !== undefined) updates.name = body.name
    if (body.is_active !== undefined) updates.is_active = body.is_active

    const { error } = await supabase.from('user').update(updates).eq('id', targetId)
    if (error) throw new Error(error.message)

    const action = body.is_active === true ? 'ENABLE'
      : body.is_active === false ? 'DISABLE'
      : 'UPDATE'

    const details = body.is_active !== undefined
      ? `${body.is_active ? 'Enabled' : 'Disabled'} admin: ${body.targetName}`
      : `Updated admin: ${body.targetName}`

    await logAction({ supabase, admin, action, targetType: 'admin', targetId, details, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/admins/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
