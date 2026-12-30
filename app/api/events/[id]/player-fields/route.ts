import { NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params
    const session = await getActiveSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const db = getDb()
    const { data: admin } = await db
      .from('user')
      .select('id, role, is_active')
      .eq('id', session.user.id)
      .single()

    if (!admin || !admin.is_active) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: fields, error } = await db
      .from('player_field_definitions')
      .select('id, field_name, field_type, is_required, is_primary, show_in_table, order_index')
      .eq('event_id', eventId)
      .order('order_index', { ascending: true })

    if (error) {
      throw new Error(error.message)
    }

    return NextResponse.json({ fields: fields ?? [] })
  } catch (err) {
    console.error('GET /api/events/[id]/player-fields:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
