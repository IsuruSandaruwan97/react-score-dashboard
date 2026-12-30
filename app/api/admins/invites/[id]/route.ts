import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { logAction, getIpFromRequest } from '@/lib/audit'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getActiveSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const db = getDb()
    const { data: currentAdmin } = await db
      .from('user')
      .select('id, name, role')
      .eq('id', session.user.id)
      .single()

    if (!currentAdmin || currentAdmin.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params

    const { data: invite, error: fetchError } = await db
      .from('admin_invites')
      .select('id, email, full_name')
      .eq('id', id)
      .is('accepted_at', null)
      .single()

    if (fetchError || !invite) {
      return NextResponse.json({ error: 'Invite not found' }, { status: 404 })
    }

    await db.from('admin_invites').delete().eq('id', id)

    await logAction({
      db,
      admin: currentAdmin,
      action: 'DELETE',
      targetType: 'invite',
      details: `Revoked invitation for ${invite.full_name} (${invite.email})`,
      ipAddress: getIpFromRequest(request),
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/admins/invites/[id] error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
