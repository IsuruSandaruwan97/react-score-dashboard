import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction, getIpFromRequest } from '@/lib/audit'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params

    const { data: invite, error: fetchError } = await supabase
      .from('admin_invites')
      .select('id, email, full_name')
      .eq('id', id)
      .is('accepted_at', null)
      .single()

    if (fetchError || !invite) {
      return NextResponse.json({ error: 'Invite not found' }, { status: 404 })
    }

    await supabase.from('admin_invites').delete().eq('id', id)

    await logAction({
      supabase,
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
