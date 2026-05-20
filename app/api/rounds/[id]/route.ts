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
    const { id: roundId } = await params
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id, name, role').eq('id', session.user.id).single()
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { is_enabled, name, eventName } = await request.json()
    const { error } = await supabase.from('rounds').update({ is_enabled }).eq('id', roundId)
    if (error) throw new Error(error.message)

    await logAction({
      supabase, admin,
      action: is_enabled ? 'ENABLE' : 'DISABLE',
      targetType: 'round', targetId: roundId,
      details: `${is_enabled ? 'Enabled' : 'Disabled'} round: ${name} in event: ${eventName}`,
      ipAddress: getIpFromRequest(request),
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/rounds/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
