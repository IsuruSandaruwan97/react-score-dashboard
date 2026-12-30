import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { logAction, getIpFromRequest } from '@/lib/audit'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { data: admin } = await db
      .from('user')
      .select('id, name, role, is_active')
      .eq('id', session.user.id)
      .single()

    if (!admin || !admin.is_active || admin.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json() as {
      external_api_enabled: boolean
      external_api_ign_field: string
      external_api_round_id: string | null
      external_api_criterion_id: string | null
    }

    const { error } = await db
      .from('events')
      .update({
        external_api_enabled: Boolean(body.external_api_enabled),
        external_api_ign_field: body.external_api_ign_field?.trim() || 'Display Name',
        external_api_round_id: body.external_api_round_id || null,
        external_api_criterion_id: body.external_api_criterion_id || null,
      })
      .eq('id', eventId)

    if (error) throw new Error(error.message)

    await logAction({
      db,
      admin,
      action: 'UPDATE',
      targetType: 'event',
      targetId: eventId,
      details: `Updated external voting API config: enabled=${body.external_api_enabled}, identifier_field=${body.external_api_ign_field}, criterion_id=${body.external_api_criterion_id ?? 'none'}`,
      ipAddress: getIpFromRequest(request),
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/events/[id]/external-api:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
