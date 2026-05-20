import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { logAction, getIpFromRequest } from '@/lib/audit'

const DEFAULT_SETTINGS_ID = '00000000-0000-0000-0000-000000000001'

export async function PATCH(request: NextRequest) {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user').select('id, name, role').eq('id', session.user.id).single()
    if (!admin || admin.role !== 'super_admin')
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await request.json() as {
      settingsId?: string
      background_color?: string
      scoreboard_count?: number
      scoreboard_title?: string
      details: string
    }

    const { settingsId = DEFAULT_SETTINGS_ID, details, ...fields } = body
    const { error } = await supabase.from('settings').upsert({ id: settingsId, updated_by: admin.id, ...fields })
    if (error) throw new Error(error.message)

    await logAction({ supabase, admin, action: 'UPDATE', targetType: 'settings', details, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/settings:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
