import { NextRequest, NextResponse } from 'next/server'
import { getActiveSession } from '@/lib/auth/api'
import { getDb } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params
    const session = await getActiveSession()
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const fromRoundId = request.nextUrl.searchParams.get('fromRoundId')
    if (!fromRoundId) return NextResponse.json({ error: 'fromRoundId required' }, { status: 400 })

    const db = getDb()

    const { data: event } = await db
      .from('events')
      .select('connected_rounds_advance_count')
      .eq('id', eventId)
      .single()

    const advanceCount = event?.connected_rounds_advance_count
    if (!advanceCount || advanceCount < 1) {
      return NextResponse.json({ advancing: [] })
    }

    const { data, error } = await db.rpc('get_advancing_players', {
      p_round_id: fromRoundId,
      p_advance_count: advanceCount,
    })

    if (error) throw new Error(error.message)

    return NextResponse.json({ advancing: data ?? [] })
  } catch (err) {
    console.error('GET /api/events/[id]/advancing-players:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
