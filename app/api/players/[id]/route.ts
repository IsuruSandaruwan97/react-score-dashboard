import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { logAction, getIpFromRequest } from '@/lib/audit'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: playerId } = await params
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { data: admin } = await db
      .from('user').select('id, name, role').eq('id', session.user.id).single()
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { fieldValues, eventName } = await request.json() as {
      fieldValues: Record<string, string | number>
      eventName: string
    }
    const { error } = await db.from('players').update({ field_values: fieldValues }).eq('id', playerId)
    if (error) throw new Error(error.message)

    await logAction({ db, admin, action: 'UPDATE', targetType: 'player', targetId: playerId, details: `Updated participant in event: ${eventName}`, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/players/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: playerId } = await params
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { data: admin } = await db
      .from('user').select('id, name, role').eq('id', session.user.id).single()
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { eventName } = await request.json() as { eventName: string }
    const { error } = await db.from('players').delete().eq('id', playerId)
    if (error) throw new Error(error.message)

    await logAction({ db, admin, action: 'DELETE', targetType: 'player', targetId: playerId, details: `Deleted participant from event: ${eventName}`, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/players/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
