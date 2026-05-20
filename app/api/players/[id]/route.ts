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
    const { id: playerId } = await params
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id, name, role').eq('id', session.user.id).single()
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { fieldValues, eventName } = await request.json() as {
      fieldValues: Record<string, string | number>
      eventName: string
    }
    const { error } = await supabase.from('players').update({ field_values: fieldValues }).eq('id', playerId)
    if (error) throw new Error(error.message)

    await logAction({ supabase, admin, action: 'UPDATE', targetType: 'player', targetId: playerId, details: `Updated player in event: ${eventName}`, ipAddress: getIpFromRequest(request) })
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
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id, name, role').eq('id', session.user.id).single()
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { eventName } = await request.json() as { eventName: string }
    const { error } = await supabase.from('players').delete().eq('id', playerId)
    if (error) throw new Error(error.message)

    await logAction({ supabase, admin, action: 'DELETE', targetType: 'player', targetId: playerId, details: `Deleted player from event: ${eventName}`, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/players/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
