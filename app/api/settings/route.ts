import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'
import { logAction, getIpFromRequest } from '@/lib/audit'

const DEFAULT_SETTINGS_ID = '00000000-0000-0000-0000-000000000001'

export async function PATCH(request: NextRequest) {
  try {
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = getDb()
    const { data: admin } = await db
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
    const { error } = await db.from('settings').upsert({ id: settingsId, updated_by: admin.id, ...fields })
    if (error) throw new Error(error.message)

    await logAction({ db, admin, action: 'UPDATE', targetType: 'settings', details, ipAddress: getIpFromRequest(request) })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('PATCH /api/settings:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
