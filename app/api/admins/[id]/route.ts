import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { hub } from '@/lib/realtime/hub'
import { logAction, getIpFromRequest } from '@/lib/audit'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetId } = await params
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { data: admin } = await db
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

    const { error } = await db.from('user').update(updates).eq('id', targetId)
    if (error) throw new Error(error.message)

    if (body.is_active === false) {
      // Sign them out everywhere.
      await db.from('session').delete().eq('userId', targetId)
      hub.closeAdmin(targetId)
    }

    const action = body.is_active === true ? 'ENABLE'
      : body.is_active === false ? 'DISABLE'
      : 'UPDATE'

    const details = body.is_active !== undefined
      ? `${body.is_active ? 'Enabled' : 'Disabled'} admin: ${body.targetName}`
      : `Updated admin: ${body.targetName}`

    await logAction({ db, admin, action, targetType: 'admin', targetId, details, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/admins/[id]:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
