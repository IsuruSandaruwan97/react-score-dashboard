import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()
    const { data: admin } = await supabase
      .from('user')
      .select('id, role, is_active')
      .eq('id', session.user.id)
      .single()

    if (!admin || !admin.is_active) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: fields, error } = await supabase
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
