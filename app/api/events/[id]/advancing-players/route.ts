import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const fromRoundId = request.nextUrl.searchParams.get('fromRoundId')
    if (!fromRoundId) return NextResponse.json({ error: 'fromRoundId required' }, { status: 400 })

    const supabase = createServiceClient()

    const { data: event } = await supabase
      .from('events')
      .select('connected_rounds_advance_count')
      .eq('id', eventId)
      .single()

    const advanceCount = event?.connected_rounds_advance_count
    if (!advanceCount || advanceCount < 1) {
      return NextResponse.json({ advancing: [] })
    }

    const { data, error } = await supabase.rpc('get_advancing_players', {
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
