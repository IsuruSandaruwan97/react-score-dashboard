import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction, getIpFromRequest } from '@/lib/audit'

export async function PATCH(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id, name, role, email').eq('id', session.user.id).single()
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json() as { name?: string; avatar_url?: string; background_color?: string }
    const updates: Record<string, string> = {}
    if (body.name !== undefined) updates.name = body.name
    if (body.avatar_url !== undefined) updates.avatar_url = body.avatar_url
    if (body.background_color !== undefined) updates.background_color = body.background_color

    const { error } = await supabase.from('user').update(updates).eq('id', admin.id)
    if (error) throw new Error(error.message)

    await logAction({ supabase, admin, action: 'UPDATE', targetType: 'admin', targetId: admin.id, details: `Updated account info for ${admin.email}`, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/profile:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
